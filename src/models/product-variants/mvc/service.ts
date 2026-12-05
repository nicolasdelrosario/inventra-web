import {
  and,
  asc,
  count,
  desc,
  eq,
  getTableColumns,
  ilike,
  inArray,
  or,
  sql,
} from "drizzle-orm";

import { ConflictError, ServiceError } from "@/core/errors";
import { filterColumns, filterNumericRange } from "@/lib/filter-columns";
import { filterDateColumn } from "@/lib/filter-date-column";
import { filterReferenceIds } from "@/lib/reference-filters";
import { ProductOptionsService } from "@/models/product-options/mvc/service";
import { ProductVariantCombinationConflictError } from "@/models/product-variants/combination-conflict";
import { ProductVariantRevisionConflictError } from "@/models/product-variants/revision-conflict";
import {
  BulkCreateProductVariantsSchema,
  CreateProductVariantSchema,
  GetProductVariantsSchema,
  UpdateProductVariantSchema,
} from "@/models/product-variants/schemas";
import { buildVariantPreview, variantCombinationKey } from "@/models/product-variants/variant-generation";
import { rethrowCatalogWriteError } from "@/models/products/write-conflicts";
import { variantHasStockInWarehouse } from "@/models/stocks/catalog";
import { db, readSnapshot } from "@/server/db";
import {
  productOptions,
  productOptionValues,
  products,
  productVariants,
  variantValues,
} from "@/server/db/schema";
import { isForeignKeyViolation } from "@/server/db/utils";

type VariantTransaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

export abstract class ProductVariantsService {
  private static async lockProduct(
    tx: VariantTransaction,
    productId: string,
    companyId: string
  ) {
    const [product] = await tx
      .select({ id: products.id })
      .from(products)
      .where(and(eq(products.id, productId), eq(products.companyId, companyId)))
      .for("update")
      .limit(1);
    if (!product) throw new ServiceError("Referencia no encontrada");
  }

  private static async validateOptionSelections(
    tx: VariantTransaction,
    productId: string,
    optionValueSelections: string[][],
    companyId: string
  ) {
    const ids = [...new Set(optionValueSelections.flat().map((id) => id.toLowerCase()))];
    if (!ids.length) return [];

    const values = await tx
      .select({ id: productOptionValues.id, optionId: productOptionValues.optionId, value: productOptionValues.value })
      .from(productOptionValues)
      .innerJoin(productOptions, eq(productOptionValues.optionId, productOptions.id))
      .where(
        and(
          eq(productOptionValues.companyId, companyId),
          eq(productOptions.companyId, companyId),
          eq(productOptions.productId, productId),
          sql`${productOptionValues.id} = any(${sql.param(ids)}::uuid[])`
        )
      );
    if (values.length !== ids.length) throw new ServiceError("Referencia no encontrada");

    const optionByValue = new Map(values.map(({ id, optionId }) => [id, optionId]));
    for (const selection of optionValueSelections) {
      const options = new Set(selection.map((id) => optionByValue.get(id.toLowerCase())));
      if (options.size !== selection.length) throw new ServiceError("Referencia no encontrada");
    }
    return values;
  }

  private static async getCombinations(tx: VariantTransaction, productId: string, companyId: string) {
    const rows = await tx.select({
      optionValueIds: sql<string[]>`coalesce(array_agg(${variantValues.optionValueId}::text) filter (where ${variantValues.id} is not null), array[]::text[])`,
    }).from(productVariants)
      .leftJoin(variantValues, and(eq(variantValues.variantId, productVariants.id), eq(variantValues.companyId, companyId)))
      .where(and(eq(productVariants.productId, productId), eq(productVariants.companyId, companyId)))
      .groupBy(productVariants.id);
    return rows.map(({ optionValueIds }) => optionValueIds);
  }

  static async getGenerationPreview(productId: string, companyId: string) {
    return readSnapshot(async (tx) => {
      const [product] = await tx.select({ sku: products.sku, costPriceCents: products.costPriceCents, salePriceCents: products.salePriceCents })
        .from(products)
        .where(and(eq(products.id, productId), eq(products.companyId, companyId)));
      if (!product) throw new ServiceError("Referencia no encontrada");
      const options = await ProductOptionsService.getAllByProduct(productId, companyId, tx);
      const existing = await this.getCombinations(tx, productId, companyId);
      return {
        ...buildVariantPreview(options, product.sku, existing),
        costPriceCents: product.costPriceCents,
        salePriceCents: product.salePriceCents,
      };
    });
  }

  static async getOptionsByProduct(
    productId: string,
    companyId: string,
    { warehouseId, selectedId, includeInactive }: { warehouseId?: string; selectedId?: string; includeInactive?: "true" } = {}
  ) {
    const selectable = warehouseId
      ? variantHasStockInWarehouse(companyId, warehouseId)
      : includeInactive ? sql`true` : eq(productVariants.isActive, true);
    return db
      .select({ ...getTableColumns(productVariants), selectable: sql<boolean>`${selectable}` })
      .from(productVariants)
      .innerJoin(products, and(eq(products.id, productVariants.productId), eq(products.companyId, companyId)))
      .where(
        and(
          eq(productVariants.productId, productId),
          eq(productVariants.companyId, companyId),
          selectedId ? or(selectable, eq(productVariants.id, selectedId)) : selectable
        )
      )
      .orderBy(asc(productVariants.name));
  }

  static async getByProduct(
    productId: string,
    input: GetProductVariantsSchema,
    companyId: string
  ) {
    const offset = (input.page - 1) * input.perPage;

    const advancedTable =
      input.filterFlag === "advancedFilters" ||
      input.filterFlag === "commandFilters";

    const advancedWhere = filterColumns({
      table: productVariants,
      filters: advancedTable ? input.filters : [],
      joinOperator: input.joinOperator,
    });

    const where = advancedTable
      ? and(
          eq(productVariants.productId, productId),
          eq(productVariants.companyId, companyId),
          advancedWhere
        )
      : and(
          eq(productVariants.productId, productId),
          eq(productVariants.companyId, companyId),

          input.name
            ? ilike(productVariants.name, `%${input.name}%`)
            : undefined,

          input.sku ? ilike(productVariants.sku, `%${input.sku}%`) : undefined,

          input.isActive
            ? eq(productVariants.isActive, input.isActive === "true")
            : undefined,

          filterNumericRange(productVariants.costPriceCents, input.costPriceCents, true),

          filterNumericRange(productVariants.salePriceCents, input.salePriceCents, true),

          input.optionValueIds.length > 0
            ? inArray(
                productVariants.id,
                db
                  .select({ variantId: variantValues.variantId })
                  .from(variantValues)
                  .where(
                    filterReferenceIds(variantValues.optionValueId, input.optionValueIds)
                  )
              )
            : undefined,

          filterDateColumn(productVariants.createdAt, "isBetween", input.createdAt)
        );

    const columns = getTableColumns(productVariants);

    const orderBy =
      input.sort.length > 0
        ? input.sort
            .map((item) => {
              const column = columns[item.id as keyof typeof columns];
              if (!column) return null;

              return item.desc ? desc(column) : asc(column);
            })
            .filter((v) => v !== null)
        : [desc(productVariants.createdAt)];

    return readSnapshot(async (tx) => {
      const data = await tx
        .select(getTableColumns(productVariants))
        .from(productVariants)
        .where(where)
        .orderBy(...orderBy, asc(productVariants.id))
        .limit(input.perPage)
        .offset(offset);

      const total = await tx
        .select({ count: count() })
        .from(productVariants)
        .where(where)
        .then((res) => res[0]?.count ?? 0);

      const variantIds = data.map((v) => v.id);

      const variantValuesData = variantIds.length
        ? await tx
            .select({
              variantId: variantValues.variantId,
              optionValueId: productOptionValues.id,
              value: productOptionValues.value,
              optionId: productOptionValues.optionId,
            })
            .from(variantValues)
            .innerJoin(
              productOptionValues,
              eq(variantValues.optionValueId, productOptionValues.id)
            )
            .innerJoin(
              productOptions,
              and(
                eq(productOptionValues.optionId, productOptions.id),
                eq(productOptions.companyId, companyId),
                eq(productOptions.productId, productId)
              )
            )
            .where(
              and(
                eq(variantValues.companyId, companyId),
                eq(productOptionValues.companyId, companyId),
                inArray(variantValues.variantId, variantIds)
              )
            )
        : [];

      const valuesByVariant = variantValuesData.reduce(
        (acc, v) => {
          acc[v.variantId] = [...(acc[v.variantId] ?? []), v];
          return acc;
        },
        {} as Record<string, typeof variantValuesData>
      );

      return {
        data: data.map((v) => ({
          ...v,
          optionValues: valuesByVariant[v.id] ?? [],
        })),
        pageCount: Math.ceil(total / input.perPage),
      };
    });
  }

  static async create(
    productId: string,
    data: CreateProductVariantSchema,
    companyId: string
  ) {
    const { optionValueIds, ...variantData } = data;

    return db.transaction(async (tx) => {
      await this.lockProduct(tx, productId, companyId);
      await this.validateOptionSelections(tx, productId, [optionValueIds], companyId);
      const [variant] = await tx
        .insert(productVariants)
        .values({ ...variantData, productId, companyId })
        .returning()
        .catch((error: unknown) => rethrowCatalogWriteError(error, variantData.sku));

      if (!variant) throw new ServiceError("Error al crear variante");

      if (optionValueIds.length > 0)
        await tx.insert(variantValues).values(
          optionValueIds.map((optionValueId) => ({
            variantId: variant.id,
            optionValueId,
            companyId,
          }))
        );

      return variant;
    });
  }

  static async bulkCreate(
    productId: string,
    data: BulkCreateProductVariantsSchema,
    companyId: string
  ) {
    return db.transaction(async (tx) => {
      await this.lockProduct(tx, productId, companyId);
      const selections = data.variants.map(({ optionValueIds }) => optionValueIds);
      const optionsChanged = "Las opciones del producto cambiaron. Actualiza la lista de pendientes.";
      const optionValues = await this.validateOptionSelections(
        tx,
        productId,
        selections,
        companyId
      ).catch((error: unknown) => {
        if (data.onlyMissingCombinations && error instanceof ServiceError) throw new ProductVariantCombinationConflictError(optionsChanged);
        throw error;
      });
      if (optionValues.some(({ value }) => !value.trim())) {
        throw new ConflictError("La generación incluye un valor vacío. Corrige la opción y vuelve a abrir la vista previa.");
      }
      if (data.onlyMissingCombinations) {
        const [options] = await tx.select({ total: count() }).from(productOptions)
          .where(and(eq(productOptions.productId, productId), eq(productOptions.companyId, companyId)));
        if (selections.some((ids) => !ids.length || ids.length !== options?.total)) {
          throw new ProductVariantCombinationConflictError(optionsChanged);
        }
        const keys = new Set(selections.map(variantCombinationKey));
        if (keys.size !== selections.length) throw new ServiceError("Cada combinación debe aparecer una sola vez.");
        const existing = await this.getCombinations(tx, productId, companyId);
        if (existing.some((ids) => keys.has(variantCombinationKey(ids)))) throw new ProductVariantCombinationConflictError();
      }
      const created = [];

      for (const variantData of data.variants) {
        const { optionValueIds, ...values } = variantData;

        const [variant] = await tx
          .insert(productVariants)
          .values({ ...values, productId, companyId })
          .returning()
          .catch((error: unknown) => rethrowCatalogWriteError(error, values.sku));

        if (!variant) throw new ServiceError("Error al crear variantes");

        if (optionValueIds.length > 0)
          await tx.insert(variantValues).values(
            optionValueIds.map((optionValueId) => ({
              variantId: variant.id,
              optionValueId,
              companyId,
            }))
          );

        created.push(variant);
      }

      return created;
    });
  }

  static async update(
    id: string,
    data: UpdateProductVariantSchema,
    companyId: string
  ) {
    const { optionValueIds, expectedUpdatedAt, ...variantData } = data;
    const scope = and(eq(productVariants.id, id), eq(productVariants.companyId, companyId));

    return db.transaction(async (tx) => {
      const [existing] = await tx
        .select({ productId: productVariants.productId })
        .from(productVariants)
        .where(scope)
        .limit(1);
      if (!existing) throw new ServiceError("Variante no encontrada");
      await this.lockProduct(tx, existing.productId, companyId);

      if (expectedUpdatedAt !== undefined) {
        const [current] = await tx.select({ updatedAt: productVariants.updatedAt })
          .from(productVariants).where(scope).for("update");
        if (!current) throw new ServiceError("Variante no encontrada");
        if (current.updatedAt.toISOString() !== expectedUpdatedAt) throw new ProductVariantRevisionConflictError();
      }
      await this.validateOptionSelections(tx, existing.productId, [optionValueIds], companyId);

      const [updated] = await tx
        .update(productVariants)
        .set({
          ...variantData,
          updatedAt: sql`greatest(clock_timestamp(), ${productVariants.updatedAt} + interval '1 millisecond')`,
        })
        .where(scope)
        .returning()
        .catch((error: unknown) => rethrowCatalogWriteError(error, variantData.sku));

      if (!updated) throw new ServiceError("Variante no encontrada");

      await tx
        .delete(variantValues)
        .where(
          and(
            eq(variantValues.variantId, id),
            eq(variantValues.companyId, companyId)
          )
        );

      if (optionValueIds.length > 0)
        await tx.insert(variantValues).values(
          optionValueIds.map((optionValueId) => ({
            variantId: id,
            optionValueId,
            companyId,
          }))
        );

      return updated;
    });
  }

  static async delete(id: string, companyId: string) {
    const [variant] = await this.deleteMany([id], companyId);
    return variant!;
  }

  static async deleteMany(ids: string[], companyId: string) {
    const selectedIds = [...new Set(ids.map((id) => id.toLowerCase()))];
    const scope = and(inArray(productVariants.id, selectedIds), eq(productVariants.companyId, companyId));
    const notFound = selectedIds.length === 1
      ? "Variante no encontrada"
      : "Una o más variantes de la selección no están disponibles.";

    return db.transaction(async (tx) => {
      const selected = await tx.select({ id: productVariants.id }).from(productVariants)
        .where(scope).orderBy(asc(productVariants.id)).for("update");
      if (selected.length !== selectedIds.length) throw new ServiceError(notFound);

      const deleted = await tx.delete(productVariants).where(scope).returning().catch((error: unknown) => {
        if (isForeignKeyViolation(error)) {
          throw new ConflictError(
            "Se conservó la selección porque alguna variante tiene existencias, lotes, órdenes de compra o historial. Puedes desactivarla desde Editar."
          );
        }
        throw error;
      });
      if (deleted.length !== selectedIds.length) throw new ServiceError(notFound);
      return deleted;
    });
  }
}
