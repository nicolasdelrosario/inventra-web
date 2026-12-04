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
import {
  CreateProductOptionSchema,
  GetProductOptionsSchema,
  UpdateProductOptionSchema,
} from "@/models/product-options/schemas";
import { db } from "@/server/db";
import {
  productOptions,
  productOptionValues,
  products,
  variantValues,
} from "@/server/db/schema";

export abstract class ProductOptionsService {
  static async getAllByProduct(productId: string, companyId: string) {
    const data = await db
      .select(getTableColumns(productOptions))
      .from(productOptions)
      .where(
        and(
          eq(productOptions.companyId, companyId),
          eq(productOptions.productId, productId)
        )
      )
      .orderBy(asc(productOptions.createdAt));

    const optionIds = data.map((o) => o.id);

    const valuesData = optionIds.length
      ? await db
          .select(getTableColumns(productOptionValues))
          .from(productOptionValues)
          .where(
            and(
              eq(productOptionValues.companyId, companyId),
              inArray(productOptionValues.optionId, optionIds)
            )
          )
          .orderBy(asc(productOptionValues.createdAt))
      : [];

    const valuesByOption = valuesData.reduce(
      (acc, v) => {
        acc[v.optionId] = [...(acc[v.optionId] ?? []), v];
        return acc;
      },
      {} as Record<string, typeof valuesData>
    );

    return data.map((o) => ({ ...o, values: valuesByOption[o.id] ?? [] }));
  }

  static async getByProduct(
    productId: string,
    input: GetProductOptionsSchema,
    companyId: string
  ) {
    const offset = (input.page - 1) * input.perPage;

    const advancedTable =
      input.filterFlag === "advancedFilters" ||
      input.filterFlag === "commandFilters";

    const advancedWhere = filterColumns({
      table: productOptions,
      filters: input.filters,
      joinOperator: input.joinOperator,
    });

    const where = advancedTable
      ? and(
          eq(productOptions.companyId, companyId),
          eq(productOptions.productId, productId),
          advancedWhere
        )
      : and(
          eq(productOptions.companyId, companyId),
          eq(productOptions.productId, productId),

          input.name
            ? ilike(productOptions.name, `%${input.name}%`)
            : undefined,

          input.values.length > 0
            ? inArray(
                productOptions.id,
                db
                  .select({ id: productOptionValues.optionId })
                  .from(productOptionValues)
                  .where(
                    and(
                      eq(productOptionValues.companyId, companyId),
                      inArray(productOptionValues.value, input.values)
                    )
                  )
              )
            : undefined,

          input.createdAt.length > 0
            ? and(
                input.createdAt[0]
                  ? gte(
                      productOptions.createdAt,
                      (() => {
                        const date = new Date(input.createdAt[0]);
                        date.setHours(0, 0, 0, 0);
                        return date;
                      })()
                    )
                  : undefined,
                input.createdAt[1]
                  ? lte(
                      productOptions.createdAt,
                      (() => {
                        const date = new Date(input.createdAt[1]);
                        date.setHours(23, 59, 59, 999);
                        return date;
                      })()
                    )
                  : undefined
              )
            : undefined
        );

    const columns = getTableColumns(productOptions);

    const orderBy =
      input.sort.length > 0
        ? input.sort
            .map((item) => {
              const column = columns[item.id as keyof typeof columns];
              if (!column) return null;

              return item.desc ? desc(column) : asc(column);
            })
            .filter((v) => v !== null)
        : [desc(productOptions.createdAt)];

    return db.transaction(async (tx) => {
      const data = await tx
        .select(getTableColumns(productOptions))
        .from(productOptions)
        .where(where)
        .orderBy(...orderBy, asc(productOptions.id))
        .limit(input.perPage)
        .offset(offset);

      const total = await tx
        .select({ count: count() })
        .from(productOptions)
        .where(where)
        .then((res) => res[0]?.count ?? 0);

      const optionIds = data.map((o) => o.id);

      const valuesData = optionIds.length
        ? await tx
            .select(getTableColumns(productOptionValues))
            .from(productOptionValues)
            .where(
              and(
                eq(productOptionValues.companyId, companyId),
                inArray(productOptionValues.optionId, optionIds)
              )
            )
            .orderBy(asc(productOptionValues.createdAt))
        : [];

      const valuesByOption = valuesData.reduce(
        (acc, v) => {
          acc[v.optionId] = [...(acc[v.optionId] ?? []), v];
          return acc;
        },
        {} as Record<string, typeof valuesData>
      );

      return {
        data: data.map((o) => ({ ...o, values: valuesByOption[o.id] ?? [] })),
        pageCount: Math.ceil(total / input.perPage),
      };
    });
  }

  static async create(
    productId: string,
    data: CreateProductOptionSchema,
    companyId: string
  ) {
    const { values, ...optionData } = data;

    return db.transaction(async (tx) => {
      const [product] = await tx
        .select({ id: products.id })
        .from(products)
        .where(
          and(eq(products.id, productId), eq(products.companyId, companyId))
        )
        .limit(1);
      if (!product) throw new ServiceError("Referencia no encontrada");

      const [option] = await tx
        .insert(productOptions)
        .values({ ...optionData, productId, companyId })
        .returning();

      if (!option) throw new ServiceError("Error al crear opción");

      const insertedValues = await tx
        .insert(productOptionValues)
        .values(
          values.map((v) => ({ value: v, optionId: option.id, companyId }))
        )
        .returning();

      return { ...option, values: insertedValues };
    });
  }

  static async update(
    id: string,
    data: UpdateProductOptionSchema,
    companyId: string
  ) {
    const { values, ...optionData } = data;

    return db.transaction(async (tx) => {
      const [option] = await tx
        .select({ productId: productOptions.productId })
        .from(productOptions)
        .where(and(eq(productOptions.id, id), eq(productOptions.companyId, companyId)))
        .limit(1);
      if (!option) throw new ServiceError("Opción no encontrada");
      const [product] = await tx
        .select({ id: products.id })
        .from(products)
        .where(and(eq(products.id, option.productId), eq(products.companyId, companyId)))
        .for("update");
      if (!product) throw new ServiceError("Opción no encontrada");

      const [updated] = await tx
        .update(productOptions)
        .set(optionData)
        .where(
          and(
            eq(productOptions.id, id),
            eq(productOptions.companyId, companyId)
          )
        )
        .returning();

      if (!updated) throw new ServiceError("Opción no encontrada");

      const currentValues = await tx
        .select()
        .from(productOptionValues)
        .where(
          and(
            eq(productOptionValues.optionId, id),
            eq(productOptionValues.companyId, companyId)
          )
        );

      const currentValuesMap = new Map(
        currentValues.map((v) => [v.value, v.id])
      );
      const newValuesSet = new Set(values);

      const valuesToDelete = currentValues.filter(
        (v) => !newValuesSet.has(v.value)
      );
      if (valuesToDelete.length > 0) {
        const [referenced] = await tx
          .select({ id: variantValues.id })
          .from(variantValues)
          .where(
            and(
              eq(variantValues.companyId, companyId),
              inArray(
                variantValues.optionValueId,
                valuesToDelete.map((value) => value.id)
              )
            )
          )
          .limit(1);
        if (referenced)
          throw new ServiceError("No se puede eliminar un valor usado por variantes");

        await tx.delete(productOptionValues).where(
          inArray(
            productOptionValues.id,
            valuesToDelete.map((v) => v.id)
          )
        );
      }

      const valuesToAdd = values.filter((v) => !currentValuesMap.has(v));
      if (valuesToAdd.length > 0) {
        await tx.insert(productOptionValues).values(
          valuesToAdd.map((v) => ({
            value: v,
            optionId: id,
            companyId,
          }))
        );
      }

      return updated;
    });
  }

  static async delete(id: string, companyId: string) {
    const [deleted] = await db.transaction(async (tx) => {
      const [option] = await tx
        .select({ productId: productOptions.productId })
        .from(productOptions)
        .where(and(eq(productOptions.id, id), eq(productOptions.companyId, companyId)))
        .limit(1);
      if (!option) return [];
      const [product] = await tx
        .select({ id: products.id })
        .from(products)
        .where(and(eq(products.id, option.productId), eq(products.companyId, companyId)))
        .for("update");
      if (!product) throw new ServiceError("Opción no encontrada");

      const values = await tx
        .select({ id: productOptionValues.id })
        .from(productOptionValues)
        .where(
          and(
            eq(productOptionValues.optionId, id),
            eq(productOptionValues.companyId, companyId)
          )
        );
      if (values.length) {
        const [referenced] = await tx
          .select({ id: variantValues.id })
          .from(variantValues)
          .where(
            and(
              eq(variantValues.companyId, companyId),
              inArray(variantValues.optionValueId, values.map(({ id }) => id))
            )
          )
          .limit(1);
        if (referenced)
          throw new ServiceError("No se puede eliminar una opción usada por variantes");
      }

      return tx
        .delete(productOptions)
        .where(
          and(eq(productOptions.id, id), eq(productOptions.companyId, companyId))
        )
        .returning();
    });

    if (!deleted) throw new ServiceError("Opción no encontrada");

    return deleted;
  }
}
