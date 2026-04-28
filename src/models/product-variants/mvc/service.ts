import {
  and,
  asc,
  count,
  desc,
  eq,
  getTableColumns,
  gte,
  ilike,
  inArray,
  lte,
} from "drizzle-orm";

import { ServiceError } from "@/core/errors";
import { filterColumns } from "@/lib/filter-columns";
import { solesToCents } from "@/lib/money";
import {
  BulkCreateProductVariantsSchema,
  CreateProductVariantSchema,
  GetProductVariantsSchema,
  UpdateProductVariantSchema,
} from "@/models/product-variants/schemas";
import { db } from "@/server/db";
import {
  productOptionValues,
  productVariants,
  variantValues,
} from "@/server/db/schema";

export abstract class ProductVariantsService {
  static async getOptionsByProduct(productId: string, companyId: string) {
    return db
      .select()
      .from(productVariants)
      .where(
        and(
          eq(productVariants.productId, productId),
          eq(productVariants.companyId, companyId),
          eq(productVariants.isActive, true)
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
      filters: input.filters,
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

          input.costPriceCents.length > 0
            ? and(
                input.costPriceCents[0]
                  ? gte(
                      productVariants.costPriceCents,
                      solesToCents(input.costPriceCents[0])
                    )
                  : undefined,
                input.costPriceCents[1]
                  ? lte(
                      productVariants.costPriceCents,
                      solesToCents(input.costPriceCents[1])
                    )
                  : undefined
              )
            : undefined,

          input.salePriceCents.length > 0
            ? and(
                input.salePriceCents[0]
                  ? gte(
                      productVariants.salePriceCents,
                      solesToCents(input.salePriceCents[0])
                    )
                  : undefined,
                input.salePriceCents[1]
                  ? lte(
                      productVariants.salePriceCents,
                      solesToCents(input.salePriceCents[1])
                    )
                  : undefined
              )
            : undefined,

          input.optionValueIds.length > 0
            ? inArray(
                productVariants.id,
                db
                  .select({ variantId: variantValues.variantId })
                  .from(variantValues)
                  .where(
                    inArray(variantValues.optionValueId, input.optionValueIds)
                  )
              )
            : undefined,

          input.createdAt.length > 0
            ? and(
                input.createdAt[0]
                  ? gte(productVariants.createdAt, new Date(input.createdAt[0]))
                  : undefined,
                input.createdAt[1]
                  ? lte(productVariants.createdAt, new Date(input.createdAt[1]))
                  : undefined
              )
            : undefined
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

    return db.transaction(async (tx) => {
      const data = await tx
        .select(getTableColumns(productVariants))
        .from(productVariants)
        .where(where)
        .orderBy(...orderBy)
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
            .where(inArray(variantValues.variantId, variantIds))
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
      const [variant] = await tx
        .insert(productVariants)
        .values({ ...variantData, productId, companyId })
        .returning();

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
      const created = [];

      for (const variantData of data.variants) {
        const { optionValueIds, ...values } = variantData;

        const [variant] = await tx
          .insert(productVariants)
          .values({ ...values, productId, companyId })
          .returning();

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
    const { optionValueIds, ...variantData } = data;

    return db.transaction(async (tx) => {
      const [updated] = await tx
        .update(productVariants)
        .set(variantData)
        .where(
          and(
            eq(productVariants.id, id),
            eq(productVariants.companyId, companyId)
          )
        )
        .returning();

      if (!updated) throw new ServiceError("Variante no encontrada");

      await tx.delete(variantValues).where(eq(variantValues.variantId, id));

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
    const [deleted] = await db
      .delete(productVariants)
      .where(
        and(
          eq(productVariants.id, id),
          eq(productVariants.companyId, companyId)
        )
      )
      .returning();

    if (!deleted) throw new ServiceError("Variante no encontrada");

    return deleted;
  }
}
