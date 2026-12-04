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
import { filterColumns, parseNumericFilter } from "@/lib/filter-columns";
import { idParamsSchema } from "@/lib/schemas";
import {
  CreateLotSchema,
  GetLotsSchema,
  UpdateLotSchema,
} from "@/models/lots/schemas";
import { db } from "@/server/db";
import {
  kardex,
  lots,
  movementItems,
  products,
  productVariants,
  warehouses,
} from "@/server/db/schema";

export abstract class LotsService {
  static async get(companyId: string) {
    return db.select().from(lots).where(eq(lots.companyId, companyId));
  }

  static async getAll(input: GetLotsSchema, companyId: string) {
    const selectedLot = input.lotId === null
      ? undefined
      : idParamsSchema.safeParse({ id: input.lotId });
    if (selectedLot && !selectedLot.success) return { data: [], pageCount: 0 };

    const offset = (input.page - 1) * input.perPage;
    const scope = and(
      eq(lots.companyId, companyId),
      selectedLot ? eq(lots.id, selectedLot.data.id) : undefined
    );

    const advancedTable =
      input.filterFlag === "advancedFilters" ||
      input.filterFlag === "commandFilters";

    const advancedWhere = filterColumns({
      table: lots,
      filters: input.filters,
      joinOperator: input.joinOperator,
      relatedColumns: {
        productName: products.name,
        variantName: productVariants.name,
        warehouseName: warehouses.name,
      },
    });

    const where = advancedTable
      ? and(scope, advancedWhere)
      : and(
          scope,

          input.lotNumber
            ? ilike(lots.lotNumber, `%${input.lotNumber}%`)
            : undefined,

          input.manufactureDate.length > 0
            ? and(
                input.manufactureDate[0]
                  ? gte(
                      lots.manufactureDate,
                      new Date(input.manufactureDate[0])
                    )
                  : undefined,
                input.manufactureDate[1]
                  ? lte(
                      lots.manufactureDate,
                      new Date(input.manufactureDate[1])
                    )
                  : undefined
              )
            : undefined,

          input.expirationDate.length > 0
            ? and(
                input.expirationDate[0]
                  ? gte(lots.expirationDate, new Date(input.expirationDate[0]))
                  : undefined,
                input.expirationDate[1]
                  ? lte(lots.expirationDate, new Date(input.expirationDate[1]))
                  : undefined
              )
            : undefined,

          input.initialQuantity.length > 0
            ? and(
                input.initialQuantity[0]
                  ? gte(
                      lots.initialQuantity,
                      parseNumericFilter(input.initialQuantity[0], false)
                    )
                  : undefined,
                input.initialQuantity[1]
                  ? lte(
                      lots.initialQuantity,
                      parseNumericFilter(input.initialQuantity[1], false)
                    )
                  : undefined
              )
            : undefined,

          input.currentQuantity.length > 0
            ? and(
                input.currentQuantity[0]
                  ? gte(
                      lots.currentQuantity,
                      parseNumericFilter(input.currentQuantity[0], false)
                    )
                  : undefined,
                input.currentQuantity[1]
                  ? lte(
                      lots.currentQuantity,
                      parseNumericFilter(input.currentQuantity[1], false)
                    )
                  : undefined
              )
            : undefined,

          input.productId.length > 0
            ? inArray(lots.productId, input.productId)
            : undefined,

          input.variantId.length > 0
            ? inArray(lots.variantId, input.variantId)
            : undefined,

          input.warehouseId.length > 0
            ? inArray(lots.warehouseId, input.warehouseId)
            : undefined
        );

    const columns = getTableColumns(lots);

    const orderBy =
      input.sort.length > 0
        ? input.sort
            .map((item) => {
              const column =
                (item.id as string) === "productId" ||
                (item.id as string) === "productName"
                  ? products.name
                  : (item.id as string) === "warehouseId" ||
                      (item.id as string) === "warehouseName"
                    ? warehouses.name
                    : columns[item.id as keyof typeof columns];

              if (!column) return null;

              return item.desc ? desc(column) : asc(column);
            })
            .filter((v) => v !== null)
        : [desc(lots.createdAt)];

    const data = await db
      .select({
        ...getTableColumns(lots),
        productName: products.name,
        variantName: productVariants.name,
        warehouseName: warehouses.name,
      })
      .from(lots)
      .innerJoin(
        products,
        and(eq(lots.productId, products.id), eq(products.companyId, companyId))
      )
      .innerJoin(
        productVariants,
        and(
          eq(lots.variantId, productVariants.id),
          eq(productVariants.companyId, companyId),
          eq(productVariants.productId, lots.productId)
        )
      )
      .innerJoin(
        warehouses,
        and(
          eq(lots.warehouseId, warehouses.id),
          eq(warehouses.companyId, companyId)
        )
      )
      .limit(input.perPage)
      .offset(offset)
      .where(where)
      .orderBy(...orderBy, asc(lots.id));

    const total = await db
      .select({ count: count() })
      .from(lots)
      .innerJoin(
        products,
        and(eq(lots.productId, products.id), eq(products.companyId, companyId))
      )
      .innerJoin(
        productVariants,
        and(
          eq(lots.variantId, productVariants.id),
          eq(productVariants.companyId, companyId),
          eq(productVariants.productId, lots.productId)
        )
      )
      .innerJoin(
        warehouses,
        and(
          eq(lots.warehouseId, warehouses.id),
          eq(warehouses.companyId, companyId)
        )
      )
      .where(where)
      .then((res) => res[0]?.count ?? 0);

    return {
      data,
      pageCount: Math.ceil(total / input.perPage),
    };
  }

  static async getById(id: string, companyId: string) {
    const [lot] = await db
      .select({
        ...getTableColumns(lots),
        productName: products.name,
        variantName: productVariants.name,
        warehouseName: warehouses.name,
      })
      .from(lots)
      .innerJoin(
        products,
        and(eq(lots.productId, products.id), eq(products.companyId, companyId))
      )
      .innerJoin(
        productVariants,
        and(
          eq(lots.variantId, productVariants.id),
          eq(productVariants.companyId, companyId),
          eq(productVariants.productId, lots.productId)
        )
      )
      .innerJoin(
        warehouses,
        and(
          eq(lots.warehouseId, warehouses.id),
          eq(warehouses.companyId, companyId)
        )
      )
      .where(and(eq(lots.id, id), eq(lots.companyId, companyId)));

    if (!lot) throw new ServiceError("Lote no encontrado");

    return lot;
  }

  static async create(data: CreateLotSchema, companyId: string) {
    const [lot] = await db.transaction(async (tx) => {
      const [product] = await tx
        .select({ id: products.id })
        .from(products)
        .where(
          and(
            eq(products.id, data.productId),
            eq(products.companyId, companyId)
          )
        )
        .limit(1);
      const [variant] = await tx
        .select({ id: productVariants.id })
        .from(productVariants)
        .where(
          and(
            eq(productVariants.id, data.variantId),
            eq(productVariants.productId, data.productId),
            eq(productVariants.companyId, companyId)
          )
        )
        .limit(1);
      const [warehouse] = await tx
        .select({ id: warehouses.id })
        .from(warehouses)
        .where(
          and(
            eq(warehouses.id, data.warehouseId),
            eq(warehouses.companyId, companyId)
          )
        )
        .limit(1);
      if (!product || !variant || !warehouse)
        throw new ServiceError("Referencia no encontrada");

      return tx
        .insert(lots)
        .values({
          ...data,
          companyId,
          initialQuantity: 0,
          currentQuantity: 0,
        })
        .returning();
    });

    if (!lot) throw new ServiceError("Error al crear lote");

    return lot;
  }

  static async update(id: string, data: UpdateLotSchema, companyId: string) {
    const [lot] = await db
      .update(lots)
      .set(data)
      .where(and(eq(lots.id, id), eq(lots.companyId, companyId)))
      .returning();

    if (!lot)
      throw new ServiceError("Lote no encontrado o error al actualizar");

    return lot;
  }

  static async delete(id: string, companyId: string) {
    const [lot] = await db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(lots)
        .where(and(eq(lots.id, id), eq(lots.companyId, companyId)))
        .for("update");
      if (!existing) throw new ServiceError("Lote no encontrado");

      const [movementReference] = await tx
        .select({ id: movementItems.id })
        .from(movementItems)
        .where(eq(movementItems.lotId, id))
        .limit(1);
      const [kardexReference] = await tx
        .select({ id: kardex.id })
        .from(kardex)
        .where(eq(kardex.lotId, id))
        .limit(1);
      if (
        existing.currentQuantity > 0 ||
        movementReference ||
        kardexReference
      ) {
        throw new ServiceError(
          "No se puede eliminar un lote con saldo o historial"
        );
      }

      return tx
        .delete(lots)
        .where(and(eq(lots.id, id), eq(lots.companyId, companyId)))
        .returning();
    });

    if (!lot) throw new ServiceError("Lote no encontrado o error al eliminar");

    return lot;
  }
}
