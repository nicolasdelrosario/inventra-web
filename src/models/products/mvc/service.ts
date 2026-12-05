import {
  and,
  asc,
  count,
  desc,
  eq,
  exists,
  getTableColumns,
  ilike,
  inArray,
  or,
  sql,
} from "drizzle-orm";

import { TagEntityType } from "@/core/constants";
import { ConflictError, ServiceError } from "@/core/errors";
import { filterColumns, filterNumericRange } from "@/lib/filter-columns";
import { filterDateColumn } from "@/lib/filter-date-column";
import { filterReferenceIds } from "@/lib/reference-filters";
import { idParamsSchema } from "@/lib/schemas";
import { writeAuditEvent } from "@/models/audit/mvc/service";
import { changedAuditFields } from "@/models/audit/redaction";
import { CustomFieldsService } from "@/models/custom-fields/mvc/service";
import { enforceDemoQuota } from "@/models/demo/quotas";
import { ProductRevisionConflictError } from "@/models/products/revision-conflict";
import {
  CreateProductSchema,
  GetProductsSchema,
  ProductOptionsQuery,
  UpdateProductSchema,
} from "@/models/products/schemas";
import { rethrowCatalogWriteError } from "@/models/products/write-conflicts";
import { variantHasStockInWarehouse } from "@/models/stocks/catalog";
import { StocksService } from "@/models/stocks/mvc/service";
import { filterEntityTags } from "@/models/taggings/filter";
import { TaggingsService } from "@/models/taggings/mvc/service";
import { requireActiveUnitForProduct } from "@/models/units-of-measure/mvc/service";
import { db, readSnapshot } from "@/server/db";
import {
  categories,
  lots,
  productCustomFieldValues,
  products,
  productVariants,
  stock,
  taggings,
  tags,
  unitsOfMeasure,
  variantValues,
} from "@/server/db/schema";
import { isForeignKeyViolation } from "@/server/db/utils";

type Product = typeof products.$inferSelect;
type MatchedVariant = Pick<
  typeof productVariants.$inferSelect,
  "id" | "name" | "sku" | "isActive"
>;
type ProductTransaction = Parameters<Parameters<typeof db.transaction>[0]>[0];
const STANDARD_VARIANT_NAME = "Estándar";

export abstract class ProductsService {
  static async get(companyId: string) {
    return db
      .select()
      .from(products)
      .where(
        and(eq(products.companyId, companyId), eq(products.isActive, true))
      );
  }

  static async getFilterOptions(companyId: string) {
    return db
      .select({ id: products.id, name: products.name, sku: products.sku })
      .from(products)
      .where(and(eq(products.companyId, companyId), eq(products.isActive, true)))
      .orderBy(asc(products.name), asc(products.sku), asc(products.id));
  }

  static async getOptions(
    companyId: string,
    { id, q, warehouseId, includeInactive, matchVariantSku, hasLots }: ProductOptionsQuery,
    queryDb: Pick<typeof db, "select"> = db
  ) {
    const search = id ? "" : (q ?? "").trim().replace(/[\\%_]/g, "\\$&");
    const eligibleVariants = (pattern?: string) => and(
      eq(productVariants.companyId, companyId),
      eq(productVariants.productId, products.id),
      warehouseId
        ? variantHasStockInWarehouse(companyId, warehouseId)
        : includeInactive ? undefined : eq(productVariants.isActive, true),
      pattern ? ilike(productVariants.sku, pattern) : undefined
    );
    const variantMatches = (pattern?: string) => exists(
      queryDb.select({ id: productVariants.id }).from(productVariants).where(eligibleVariants(pattern))
    );
    const exactVariants = matchVariantSku && search
      ? queryDb
          .select({
            variant: sql<MatchedVariant>`jsonb_build_object(
              'id', ${productVariants.id}, 'name', ${productVariants.name},
              'sku', ${productVariants.sku}, 'isActive', ${productVariants.isActive}
            )`.as("variant"),
          })
          .from(productVariants)
          .where(eligibleVariants(search))
          .limit(2)
          .as("exact_variants")
      : undefined;
    const pattern = `%${search}%`;
    const exactSkuMatch = search
      ? or(ilike(products.sku, search), variantMatches(search))
      : undefined;

    return queryDb
      .select({
        id: products.id, name: products.name, sku: products.sku,
        hasLots: products.hasLots, isActive: products.isActive,
        ...(exactVariants && {
          matchedVariant: sql<MatchedVariant | null>`(
            select case when count(*) = 1 then jsonb_agg(${exactVariants.variant})->0 end
            from ${exactVariants}
          )`,
        }),
      })
      .from(products)
      .where(and(
        eq(products.companyId, companyId),
        hasLots ? eq(products.hasLots, true) : undefined,
        id ? eq(products.id, id) : warehouseId ? variantMatches() : includeInactive ? undefined : eq(products.isActive, true),
        search ? or(
          ilike(products.name, pattern), ilike(products.sku, pattern), variantMatches(pattern)
        ) : undefined
      ))
      .orderBy(...(exactSkuMatch ? [desc(exactSkuMatch)] : []), asc(products.name), asc(products.id))
      .limit(20);
  }

  static async getAll(
    input: GetProductsSchema,
    companyId: string,
    { includeCustomFieldValues = true }: { includeCustomFieldValues?: boolean } = {}
  ) {
    const offset = (input.page - 1) * input.perPage;

    const advancedTable =
      input.filterFlag === "advancedFilters" ||
      input.filterFlag === "commandFilters";

    const advancedWhere = filterColumns({
      table: products,
      filters: advancedTable ? input.filters : [],
      joinOperator: input.joinOperator,
      resolveFilter: (filter) =>
        filterEntityTags(filter, products.id, TagEntityType.PRODUCT, companyId),
      relatedColumns: {
        categoryName: categories.name,
        unitOfMeasureName: unitsOfMeasure.name,
      },
    });

    const where = advancedTable
      ? and(eq(products.companyId, companyId), advancedWhere)
      : and(
          eq(products.companyId, companyId),

          input.name ? ilike(products.name, `%${input.name}%`) : undefined,

          input.description
            ? ilike(products.description, `%${input.description}%`)
            : undefined,

          input.sku ? ilike(products.sku, `%${input.sku}%`) : undefined,

          input.hasVariants
            ? eq(products.hasVariants, input.hasVariants === "true")
            : undefined,

          input.hasLots
            ? eq(products.hasLots, input.hasLots === "true")
            : undefined,

          input.isActive
            ? eq(products.isActive, input.isActive === "true")
            : undefined,

          filterNumericRange(products.costPriceCents, input.costPriceCents, true),

          filterNumericRange(products.salePriceCents, input.salePriceCents, true),

          filterReferenceIds(products.categoryId, input.categoryId),
          filterReferenceIds(products.unitOfMeasureId, input.unitOfMeasureId),

          input.tagIds.length > 0
            ? inArray(
                products.id,
                db
                  .select({ id: taggings.entityId })
                  .from(taggings)
                  .where(
                    and(
                      eq(taggings.companyId, companyId),
                      eq(taggings.entityType, TagEntityType.PRODUCT),
                      filterReferenceIds(taggings.tagId, input.tagIds)
                    )
                  )
              )
            : undefined,

          filterDateColumn(products.createdAt, "isBetween", input.createdAt)
        );

    const sortColumns = {
      ...getTableColumns(products),
      categoryId: categories.name,
      categoryName: categories.name,
      unitOfMeasureId: unitsOfMeasure.name,
      unitOfMeasureName: unitsOfMeasure.name,
    };

    const orderBy =
      input.sort.length > 0
        ? input.sort
            .map((item) => {
              if (!Object.hasOwn(sortColumns, item.id)) return null;
              const column = sortColumns[item.id as keyof typeof sortColumns];
              return item.desc ? desc(column) : asc(column);
            })
            .filter((v) => v !== null)
        : [desc(products.createdAt)];

    return readSnapshot(async (tx) => {
      const data = await tx
        .select({
          ...getTableColumns(products),
          categoryName: categories.name,
          unitOfMeasureName: unitsOfMeasure.name,
        })
        .from(products)
        .leftJoin(
          categories,
          and(
            eq(products.categoryId, categories.id),
            eq(categories.companyId, companyId)
          )
        )
        .leftJoin(
          unitsOfMeasure,
          and(
            eq(products.unitOfMeasureId, unitsOfMeasure.id),
            eq(unitsOfMeasure.companyId, companyId)
          )
        )
        .limit(input.perPage)
        .offset(offset)
        .where(where)
        .orderBy(...orderBy, asc(products.id));

      const total = await tx
        .select({ count: count() })
        .from(products)
        .leftJoin(
          categories,
          and(
            eq(products.categoryId, categories.id),
            eq(categories.companyId, companyId)
          )
        )
        .leftJoin(
          unitsOfMeasure,
          and(
            eq(products.unitOfMeasureId, unitsOfMeasure.id),
            eq(unitsOfMeasure.companyId, companyId)
          )
        )
        .where(where)
        .then((res) => res[0]?.count ?? 0);

      const productIds = data.map((p) => p.id);

      const tagsData = productIds.length
        ? await tx
            .select({
              entityId: taggings.entityId,
              id: tags.id,
              name: tags.name,
              color: tags.color,
              isActive: tags.isActive,
            })
            .from(taggings)
            .innerJoin(
              tags,
              and(eq(taggings.tagId, tags.id), eq(tags.companyId, companyId))
            )
            .where(
              and(
                eq(taggings.companyId, companyId),
                eq(taggings.entityType, TagEntityType.PRODUCT),
                inArray(taggings.entityId, productIds)
              )
            )
        : [];

      const tagsByProduct = tagsData.reduce<Record<string, typeof tagsData>>(
        (acc, tag) => {
          acc[tag.entityId] = [...(acc[tag.entityId] ?? []), tag];
          return acc;
        },
        {}
      );

      const customValues = includeCustomFieldValues && productIds.length
        ? await tx
            .select({
              productId: productCustomFieldValues.productId,
              definitionId: productCustomFieldValues.definitionId,
              fieldType: productCustomFieldValues.fieldType,
              textValue: productCustomFieldValues.textValue,
              numberValue: productCustomFieldValues.numberValue,
              dateValue: productCustomFieldValues.dateValue,
              booleanValue: productCustomFieldValues.booleanValue,
            })
            .from(productCustomFieldValues)
            .where(
              and(
                eq(productCustomFieldValues.companyId, companyId),
                inArray(productCustomFieldValues.productId, productIds)
              )
            )
        : [];
      const customValuesByProduct: Record<string, typeof customValues> = {};
      for (const value of customValues) {
        (customValuesByProduct[value.productId] ??= []).push(value);
      }

      return {
        data: data.map((p) => ({
          ...p,
          tags: tagsByProduct[p.id] ?? [],
          customFieldValues: (customValuesByProduct[p.id] ?? []).map((value) => ({
            id: value.definitionId,
            type: value.fieldType,
            value:
              value.textValue ??
              value.numberValue ??
              value.dateValue ??
              value.booleanValue,
          })),
        })),
        pageCount: Math.ceil(total / input.perPage),
      };
    });
  }

  static async getNameById(id: string, companyId: string) {
    if (!idParamsSchema.safeParse({ id }).success) return undefined;
    const [product] = await db
      .select({ name: products.name })
      .from(products)
      .where(and(eq(products.id, id), eq(products.companyId, companyId)));
    return product?.name;
  }

  static async getById(id: string, companyId: string) {
    return readSnapshot((tx) => this.readProduct(id, companyId, tx));
  }

  static async getDetail(id: string, companyId: string, includeStock: boolean) {
    return readSnapshot(async (tx) => {
      const product = await this.readProduct(id, companyId, tx);
      const stock = includeStock ? await StocksService.getProductBalance(id, companyId, tx) : undefined;
      return { product, stock };
    });
  }

  private static async readProduct(id: string, companyId: string, tx: ProductTransaction) {
    const [product] = await tx
      .select({
        ...getTableColumns(products),
        categoryName: categories.name,
        unitOfMeasureName: unitsOfMeasure.name,
      })
      .from(products)
      .leftJoin(
        categories,
        and(
          eq(products.categoryId, categories.id),
          eq(categories.companyId, companyId)
        )
      )
      .leftJoin(
        unitsOfMeasure,
        and(
          eq(products.unitOfMeasureId, unitsOfMeasure.id),
          eq(unitsOfMeasure.companyId, companyId)
        )
      )
      .where(and(eq(products.id, id), eq(products.companyId, companyId)));

    if (!product) throw new ServiceError("Producto no encontrado");

    const tagsData = await tx
      .select({
        id: tags.id,
        entityId: taggings.entityId,
        name: tags.name,
        color: tags.color,
        isActive: tags.isActive,
      })
      .from(taggings)
      .innerJoin(
        tags,
        and(eq(taggings.tagId, tags.id), eq(tags.companyId, companyId))
      )
      .where(
        and(
          eq(taggings.companyId, companyId),
          eq(taggings.entityType, TagEntityType.PRODUCT),
          eq(taggings.entityId, id)
        )
      );

    const customFieldValues = await CustomFieldsService.getProductValues(
      id,
      companyId,
      tx
    );
    return { ...product, tags: tagsData, customFieldValues };
  }

  private static async auditSnapshot(tx: ProductTransaction, product: Product) {
    const [tagRows, customFieldRows] = await Promise.all([
      tx
        .select({ id: taggings.tagId })
        .from(taggings)
        .where(
          and(
            eq(taggings.companyId, product.companyId),
            eq(taggings.entityId, product.id),
            eq(taggings.entityType, TagEntityType.PRODUCT)
          )
        ),
      tx
        .select({ id: productCustomFieldValues.definitionId })
        .from(productCustomFieldValues)
        .where(
          and(
            eq(productCustomFieldValues.companyId, product.companyId),
            eq(productCustomFieldValues.productId, product.id)
          )
        ),
    ]);
    return {
      ...product,
      tagIds: tagRows.map(({ id }) => id),
      customFieldIds: customFieldRows.map(({ id }) => id),
    };
  }

  static async create(
    data: CreateProductSchema,
    companyId: string,
    userId: string
  ) {
    const { tagIds, customFieldValues, ...values } = data;

    const created = await db.transaction(async (tx) => {
      await enforceDemoQuota(tx, companyId, "products");
      if (
        values.categoryId &&
        !(
          await tx
            .select({ id: categories.id })
            .from(categories)
            .where(
              and(
                eq(categories.id, values.categoryId),
                eq(categories.companyId, companyId)
              )
            )
            .limit(1)
        ).length
      )
        throw new ServiceError("Referencia no encontrada");
      if (values.unitOfMeasureId)
        await requireActiveUnitForProduct(tx, companyId, values.unitOfMeasureId);

      const [product] = await tx
        .insert(products)
        .values({
          ...values,
          companyId,
        })
        .returning()
        .catch((error: unknown) => rethrowCatalogWriteError(error, values.sku));

      if (!product) throw new ServiceError("Error al crear producto");
      if (!product.hasVariants) {
        await tx
          .insert(productVariants)
          .values({
            companyId,
            productId: product.id,
            name: STANDARD_VARIANT_NAME,
            sku: product.sku,
            costPriceCents: product.costPriceCents,
            salePriceCents: product.salePriceCents,
            isActive: true,
          })
          .catch((error: unknown) => rethrowCatalogWriteError(error, product.sku));
      }
      await CustomFieldsService.saveProductValues(
        tx,
        product.id,
        companyId,
        customFieldValues
      );

      if (tagIds?.length) {
        await TaggingsService.replaceTags(tx, { companyId, entityId: product.id, entityType: TagEntityType.PRODUCT, tagIds });
      }

      await writeAuditEvent({
        tx,
        companyId,
        actor: { type: "user", id: userId },
        action: "create",
        entityType: "products",
        entityId: product.id,
        before: null,
        after: {
          ...(await this.auditSnapshot(tx, product)),
          customFieldValuesTouched: Object.values(customFieldValues ?? {}).some(
            (value) => value !== undefined
          ),
        },
      });

      return product;
    });

    return created;
  }

  static async update(
    id: string,
    data: UpdateProductSchema,
    companyId: string,
    userId: string
  ) {
    const { tagIds, customFieldValues, expectedUpdatedAt, expectedCustomFieldValues, ...values } = data;

    const updated = await db.transaction(async (tx) => {
      const [before] = await tx
        .select()
        .from(products)
        .where(and(eq(products.id, id), eq(products.companyId, companyId)))
        .for("update");
      if (!before) throw new ServiceError("Producto no encontrado");
      if (expectedUpdatedAt !== undefined && expectedUpdatedAt !== before.updatedAt.toISOString()) {
        throw new ProductRevisionConflictError();
      }
      if (customFieldValues && expectedCustomFieldValues) {
        const entries = Object.entries(expectedCustomFieldValues);
        const expected = new Map(entries.map(([id, value]) => [id.toLowerCase(), value]));
        if (expected.size !== entries.length) throw new ServiceError("Envía un solo valor anterior por campo personalizado.");
        const checked = Object.keys(customFieldValues).map((id) => id.toLowerCase()).filter((id) => expected.has(id));
        if (checked.length) {
          const fields = await CustomFieldsService.getProductValues(id, companyId, tx);
          const current = new Map(fields.map(({ id, value }) => [id, value]));
          if (checked.some((id) => (current.get(id) ?? null) !== expected.get(id))) {
            throw new ProductRevisionConflictError();
          }
        }
      }

      if (
        values.categoryId &&
        !(
          await tx
            .select({ id: categories.id })
            .from(categories)
            .where(
              and(
                eq(categories.id, values.categoryId),
                eq(categories.companyId, companyId)
              )
            )
            .limit(1)
        ).length
      )
        throw new ServiceError("Referencia no encontrada");
      if (values.unitOfMeasureId && values.unitOfMeasureId.toLowerCase() !== before.unitOfMeasureId)
        await requireActiveUnitForProduct(tx, companyId, values.unitOfMeasureId);

      if (values.hasLots !== undefined && values.hasLots !== before.hasLots) {
        const [stockRows, lotRows] = await Promise.all([
          tx
            .select({
              variantId: stock.variantId,
              warehouseId: stock.warehouseId,
              quantity: stock.quantity,
            })
            .from(stock)
            .where(
              and(eq(stock.companyId, companyId), eq(stock.productId, id))
            ),
          tx
            .select({
              variantId: lots.variantId,
              warehouseId: lots.warehouseId,
              quantity: lots.currentQuantity,
            })
            .from(lots)
            .where(and(eq(lots.companyId, companyId), eq(lots.productId, id))),
        ]);
        if (!values.hasLots && lotRows.some(({ quantity }) => quantity > 0)) {
          throw new ConflictError(
            "El producto tiene lotes con saldo. Puedes desactivar el seguimiento cuando todos estén sin saldo."
          );
        }
        const balances = new Map<string, number>();
        for (const row of stockRows)
          balances.set(`${row.variantId}:${row.warehouseId}`, row.quantity);
        for (const row of lotRows) {
          const key = `${row.variantId}:${row.warehouseId}`;
          balances.set(key, (balances.get(key) ?? 0) - row.quantity);
        }
        if ([...balances.values()].some((balance) => balance !== 0))
          throw new ServiceError(
            "No se puede cambiar el uso de lotes con saldos incompatibles"
          );
      }
      const auditBefore = await this.auditSnapshot(tx, before);
      const catalogChanged = (Object.keys(values) as (keyof typeof values)[]).some((field) => {
        const value = values[field];
        const normalized = typeof value === "string" && (field === "categoryId" || field === "unitOfMeasureId")
          ? value.toLowerCase()
          : value;
        return normalized !== undefined && normalized !== before[field];
      });
      const nextTags = tagIds ?? [];
      const previousTags = new Set(auditBefore.tagIds);
      const tagsChanged = tagIds !== undefined && (
        nextTags.length !== previousTags.size || nextTags.some((tagId) => !previousTags.has(tagId.toLowerCase()))
      );

      const [product] = await tx
        .update(products)
        .set({
          ...values,
          updatedAt: catalogChanged || tagsChanged
            ? sql`greatest(clock_timestamp(), ${products.updatedAt} + interval '1 millisecond')`
            : undefined,
        })
        .where(and(eq(products.id, id), eq(products.companyId, companyId)))
        .returning()
        .catch((error: unknown) => rethrowCatalogWriteError(error, values.sku));

      if (!product) throw new ServiceError("Producto no encontrado");
      await this.updateSharedStandardVariant(tx, before, product);
      await CustomFieldsService.saveProductValues(
        tx,
        id,
        companyId,
        customFieldValues
      );

      if (tagIds !== undefined) {
        await TaggingsService.replaceTags(tx, {
          companyId, entityId: id, entityType: TagEntityType.PRODUCT, tagIds: tagIds ?? [],
        });
      }

      await writeAuditEvent({
        tx,
        companyId,
        actor: { type: "user", id: userId },
        action: "update",
        entityType: "products",
        entityId: product.id,
        before: auditBefore,
        after: {
          ...(await this.auditSnapshot(tx, product)),
          changedFields: changedAuditFields("products", before, product),
          customFieldValuesTouched: Object.values(customFieldValues ?? {}).some(
            (value) => value !== undefined
          ),
        },
      });

      return product;
    });

    return updated;
  }

  private static async updateSharedStandardVariant(
    tx: ProductTransaction,
    before: Product,
    product: Product
  ) {
    if (before.hasVariants || product.hasVariants || (
      before.sku === product.sku &&
      before.costPriceCents === product.costPriceCents &&
      before.salePriceCents === product.salePriceCents
    )) return;

    const hasOptions = exists(tx.select({ id: variantValues.id })
      .from(variantValues)
      .where(eq(variantValues.variantId, productVariants.id)));
    const [variant, other] = await tx
      .select({
        id: productVariants.id,
        name: productVariants.name,
        sku: productVariants.sku,
        costPriceCents: productVariants.costPriceCents,
        salePriceCents: productVariants.salePriceCents,
        hasOptions,
      })
      .from(productVariants)
      .where(and(eq(productVariants.companyId, product.companyId), eq(productVariants.productId, product.id)))
      .orderBy(asc(productVariants.id))
      .limit(2)
      .for("update");
    if (!variant || other || variant.name !== STANDARD_VARIANT_NAME || variant.hasOptions) return;

    const sku = variant.sku === before.sku ? product.sku : variant.sku;
    const costPriceCents = variant.costPriceCents === before.costPriceCents
      ? product.costPriceCents : variant.costPriceCents;
    const salePriceCents = variant.salePriceCents === before.salePriceCents
      ? product.salePriceCents : variant.salePriceCents;
    if (sku === variant.sku && costPriceCents === variant.costPriceCents && salePriceCents === variant.salePriceCents) return;

    await tx.update(productVariants)
      .set({
        sku, costPriceCents, salePriceCents,
        updatedAt: sql`greatest(clock_timestamp(), ${productVariants.updatedAt} + interval '1 millisecond')`,
      })
      .where(and(eq(productVariants.id, variant.id), eq(productVariants.companyId, product.companyId)))
      .catch((error: unknown) => rethrowCatalogWriteError(error, sku));
  }

  static async delete(id: string, companyId: string, userId: string) {
    const [product] = await this.deleteMany([id], companyId, userId);
    return product!;
  }

  static async deleteMany(ids: string[], companyId: string, userId: string) {
    const selectedIds = [...new Set(ids.map((id) => id.toLowerCase()))];
    const scope = and(inArray(products.id, selectedIds), eq(products.companyId, companyId));
    const notFound = selectedIds.length === 1
      ? "Producto no encontrado"
      : "Uno o más productos de la selección no están disponibles.";

    return db.transaction(async (tx) => {
      const selected = await tx
        .select()
        .from(products)
        .where(scope)
        .orderBy(asc(products.id))
        .for("update");
      if (selected.length !== selectedIds.length) throw new ServiceError(notFound);

      const snapshots = [];
      for (const product of selected) snapshots.push(await this.auditSnapshot(tx, product));

      const deleted = await tx.delete(products).where(scope).returning().catch((error: unknown) => {
        if (isForeignKeyViolation(error)) {
          throw new ConflictError(
            "Se conservó la selección porque algún producto tiene existencias, lotes, órdenes de compra o historial. Puedes desactivarlo desde Editar."
          );
        }
        throw error;
      });
      if (deleted.length !== selectedIds.length) throw new ServiceError(notFound);

      for (const before of snapshots) {
        await writeAuditEvent({
          tx,
          companyId,
          actor: { type: "user", id: userId },
          action: "delete",
          entityType: "products",
          entityId: before.id,
          before,
          after: null,
        });
      }
      return deleted;
    });
  }
}
