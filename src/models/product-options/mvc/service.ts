import {
  and,
  asc,
  count,
  desc,
  eq,
  getTableColumns,
  ilike,
  inArray,
  isNotNull,
  ne,
  or,
  sql,
} from "drizzle-orm";

import { ConflictError, ServiceError } from "@/core/errors";
import { filterColumns } from "@/lib/filter-columns";
import { filterDateColumn } from "@/lib/filter-date-column";
import { ProductOptionRevisionConflictError } from "@/models/product-options/revision-conflict";
import {
  CreateProductOptionSchema,
  GetProductOptionsSchema,
  UpdateProductOptionSchema,
} from "@/models/product-options/schemas";
import { db, readSnapshot } from "@/server/db";
import {
  productOptions,
  productOptionValues,
  products,
  variantValues,
} from "@/server/db/schema";
import { getUniqueViolationConstraint } from "@/server/db/utils";

type OptionReader = Pick<Parameters<Parameters<typeof db.transaction>[0]>[0], "select">;

function rethrowOptionNameConflict(error: unknown): never {
  if (getUniqueViolationConstraint(error) === "product_options_name_product_unique_idx") {
    throw new ConflictError("Ya existe una opción con ese nombre para este producto.");
  }
  throw error;
}

export abstract class ProductOptionsService {
  static async getAllByProduct(productId: string, companyId: string, reader: OptionReader = db) {
    const data = await reader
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
      ? await reader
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
      filters: advancedTable ? input.filters : [],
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

          filterDateColumn(productOptions.createdAt, "isBetween", input.createdAt)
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

    return readSnapshot(async (tx) => {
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
        .for("key share")
        .limit(1);
      if (!product) throw new ServiceError("Referencia no encontrada");

      const [option] = await tx
        .insert(productOptions)
        .values({ ...optionData, productId, companyId })
        .returning()
        .catch(rethrowOptionNameConflict);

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
    const { values, expectedUpdatedAt, ...optionData } = data;
    const scope = and(eq(productOptions.id, id), eq(productOptions.companyId, companyId));

    return db.transaction(async (tx) => {
      const [option] = await tx
        .select({ productId: productOptions.productId })
        .from(productOptions)
        .where(scope)
        .limit(1);
      if (!option) throw new ServiceError("Opción no encontrada");
      const [product] = await tx
        .select({ id: products.id })
        .from(products)
        .where(and(eq(products.id, option.productId), eq(products.companyId, companyId)))
        .for("update");
      if (!product) throw new ServiceError("Opción no encontrada");

      if (expectedUpdatedAt !== undefined) {
        const [current] = await tx.select({ updatedAt: productOptions.updatedAt })
          .from(productOptions).where(scope).for("update");
        if (!current) throw new ServiceError("Opción no encontrada");
        if (current.updatedAt.toISOString() !== expectedUpdatedAt) throw new ProductOptionRevisionConflictError();
      }

      const [updated] = await tx
        .update(productOptions)
        .set({
          ...optionData,
          updatedAt: sql`greatest(clock_timestamp(), ${productOptions.updatedAt} + interval '1 millisecond')`,
        })
        .where(scope)
        .returning()
        .catch(rethrowOptionNameConflict);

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
      if (values.includes("") && !currentValuesMap.has("")) {
        throw new ServiceError("Escribe un valor con contenido. Solo puedes conservar un valor vacío que ya estaba guardado.");
      }
      const newValuesSet = new Set(values);

      const valuesToDelete = currentValues.filter(
        (v) => !newValuesSet.has(v.value)
      );
      if (valuesToDelete.length > 0) {
        const referenced = await tx
          .selectDistinct({ value: productOptionValues.value })
          .from(productOptionValues)
          .innerJoin(variantValues, eq(variantValues.optionValueId, productOptionValues.id))
          .where(inArray(productOptionValues.id, valuesToDelete.map((value) => value.id)))
          .orderBy(asc(productOptionValues.value));
        if (referenced.length) {
          const labels = new Intl.ListFormat("es").format(referenced.map(({ value }) => value ? `«${value}»` : "el valor vacío"));
          throw new ConflictError(`No se puede eliminar un valor usado por variantes. Conserva ${labels}.`);
        }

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
    const [deleted] = await this.deleteMany([id], companyId);
    return deleted!;
  }

  static async deleteMany(ids: string[], companyId: string) {
    const selectedIds = [...new Set(ids.map((id) => id.toLowerCase()))];
    const optionScope = and(
      eq(productOptions.companyId, companyId),
      inArray(productOptions.id, selectedIds)
    );
    const notFound = selectedIds.length === 1
      ? "Opción no encontrada"
      : "Una o más opciones de la selección no están disponibles.";

    return db.transaction(async (tx) => {
      const parentIds = tx.select({ id: productOptions.productId })
        .from(productOptions)
        .where(optionScope);
      const lockedProducts = await tx
        .select({ id: products.id })
        .from(products)
        .where(and(eq(products.companyId, companyId), inArray(products.id, parentIds)))
        .orderBy(asc(products.id))
        .for("update");

      const scope = and(
        optionScope,
        inArray(productOptions.productId, lockedProducts.map(({ id }) => id))
      );
      const selected = await tx
        .select({ id: productOptions.id })
        .from(productOptions)
        .where(scope)
        .orderBy(asc(productOptions.id))
        .for("update");
      if (selected.length !== selectedIds.length) throw new ServiceError(notFound);

      // Lock values before checking for references because both foreign keys can cascade.
      const valueScope = inArray(productOptionValues.optionId, selectedIds);
      await tx
        .select({ id: productOptionValues.id })
        .from(productOptionValues)
        .where(valueScope)
        .orderBy(asc(productOptionValues.id))
        .for("update");

      const [referenced] = await tx
        .select({ id: productOptionValues.id })
        .from(productOptionValues)
        .leftJoin(variantValues, eq(variantValues.optionValueId, productOptionValues.id))
        .where(
          and(
            valueScope,
            or(ne(productOptionValues.companyId, companyId), isNotNull(variantValues.id))
          )
        )
        .limit(1);
      if (referenced)
        throw new ConflictError(
          "No se puede eliminar una opción usada por variantes o con referencias incompatibles. Se conservó la selección."
        );

      const deleted = await tx
        .delete(productOptions)
        .where(scope)
        .returning();
      if (deleted.length !== selectedIds.length) throw new ServiceError(notFound);
      return deleted;
    });
  }
}
