import {
  and,
  asc,
  count,
  desc,
  eq,
  getTableColumns,
  gte,
  inArray,
  lte,
} from "drizzle-orm";

import { filterColumns } from "@/lib/filter-columns";
import { GetKardexSchema } from "@/models/kardex/schemas";
import { db } from "@/server/db";
import {
  kardex,
  lots,
  movements,
  products,
  productVariants,
  users,
  warehouses,
} from "@/server/db/schema";

type DbTransaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

export abstract class KardexService {
  static async getAll(input: GetKardexSchema, companyId: string) {
    const offset = (input.page - 1) * input.perPage;

    const advancedTable =
      input.filterFlag === "advancedFilters" ||
      input.filterFlag === "commandFilters";

    const advancedWhere = filterColumns({
      table: kardex,
      filters: input.filters,
      joinOperator: input.joinOperator,
    });

    const where = advancedTable
      ? and(eq(kardex.companyId, companyId), advancedWhere)
      : and(
          eq(kardex.companyId, companyId),

          input.type.length > 0 ? inArray(kardex.type, input.type) : undefined,

          input.reason.length > 0
            ? inArray(kardex.reason, input.reason)
            : undefined,

          input.productId.length > 0
            ? inArray(kardex.productId, input.productId)
            : undefined,

          input.variantId.length > 0
            ? inArray(kardex.variantId, input.variantId)
            : undefined,

          input.warehouseId.length > 0
            ? inArray(kardex.warehouseId, input.warehouseId)
            : undefined,

          input.lotId.length > 0
            ? inArray(kardex.lotId, input.lotId)
            : undefined,

          input.movementId.length > 0
            ? inArray(kardex.movementId, input.movementId)
            : undefined,

          input.createdAt.length > 0
            ? and(
                input.createdAt[0]
                  ? gte(
                      kardex.createdAt,
                      (() => {
                        const date = new Date(input.createdAt[0]);

                        date.setHours(0, 0, 0, 0);

                        return date;
                      })()
                    )
                  : undefined,

                input.createdAt[1]
                  ? lte(
                      kardex.createdAt,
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

    const columns = getTableColumns(kardex);

    const orderBy =
      input.sort.length > 0
        ? input.sort
            .map((item) => {
              const sortId = String(item.id);

              const column = columns[sortId as keyof typeof columns];

              if (!column) return null;

              return item.desc ? desc(column) : asc(column);
            })
            .filter((v) => v !== null)
        : [desc(kardex.createdAt)];

    return db.transaction(async (tx) => {
      const data = await tx
        .select({
          ...getTableColumns(kardex),

          movementReferenceNumber: movements.referenceNumber,
          movementNotes: movements.notes,

          productName: products.name,
          variantName: productVariants.name,

          warehouseName: warehouses.name,

          lotNumber: lots.lotNumber,

          responsibleUserName: users.name,
          responsibleUserLastName: users.paternalLastName,
        })
        .from(kardex)
        .innerJoin(movements, eq(kardex.movementId, movements.id))
        .innerJoin(products, eq(kardex.productId, products.id))
        .innerJoin(productVariants, eq(kardex.variantId, productVariants.id))
        .innerJoin(warehouses, eq(kardex.warehouseId, warehouses.id))
        .leftJoin(lots, eq(kardex.lotId, lots.id))
        .leftJoin(users, eq(movements.responsibleUserId, users.id))
        .where(where)
        .orderBy(...orderBy)
        .limit(input.perPage)
        .offset(offset);

      const total = await tx
        .select({
          count: count(),
        })
        .from(kardex)
        .where(where)
        .then((res) => res[0]?.count ?? 0);

      return {
        data,
        pageCount: Math.ceil(total / input.perPage),
      };
    });
  }

  static async getById(id: string, companyId: string) {
    const [entry] = await db
      .select({
        ...getTableColumns(kardex),

        movementReferenceNumber: movements.referenceNumber,
        movementNotes: movements.notes,

        productName: products.name,
        variantName: productVariants.name,

        warehouseName: warehouses.name,

        lotNumber: lots.lotNumber,

        responsibleUserName: users.name,
        responsibleUserLastName: users.paternalLastName,
      })
      .from(kardex)
      .innerJoin(movements, eq(kardex.movementId, movements.id))
      .innerJoin(products, eq(kardex.productId, products.id))
      .innerJoin(productVariants, eq(kardex.variantId, productVariants.id))
      .innerJoin(warehouses, eq(kardex.warehouseId, warehouses.id))
      .leftJoin(lots, eq(kardex.lotId, lots.id))
      .leftJoin(users, eq(movements.responsibleUserId, users.id))
      .where(and(eq(kardex.id, id), eq(kardex.companyId, companyId)));

    if (!entry) {
      throw new Error("Registro kardex no encontrado");
    }

    return entry;
  }

  static async createEntry(
    tx: DbTransaction,
    {
      companyId,
      movementId,
      movementItemId,
      productId,
      variantId,
      warehouseId,
      lotId,
      type,
      reason,
      quantity,
      unitCostCents,
      isEntry,
    }: {
      companyId: string;
      movementId: string;
      movementItemId: string;
      productId: string;
      variantId: string;
      warehouseId: string;
      lotId?: string | null;
      type: (typeof kardex.$inferInsert)["type"];
      reason: (typeof kardex.$inferInsert)["reason"];
      quantity: number;
      unitCostCents: number;
      isEntry: boolean;
    }
  ) {
    const [lastEntry] = await tx
      .select()
      .from(kardex)
      .where(
        and(
          eq(kardex.companyId, companyId),
          eq(kardex.productId, productId),
          eq(kardex.variantId, variantId),
          eq(kardex.warehouseId, warehouseId)
        )
      )
      .orderBy(desc(kardex.createdAt))
      .limit(1);

    const previousBalanceQuantity = lastEntry?.balanceQuantity ?? 0;

    const previousBalanceValue = lastEntry?.balanceValueCents ?? 0;

    if (!isEntry && previousBalanceQuantity < quantity) {
      throw new Error("Stock insuficiente para realizar la salida");
    }

    const entryQuantity = isEntry ? quantity : 0;

    const exitQuantity = isEntry ? 0 : quantity;

    const balanceQuantity = isEntry
      ? previousBalanceQuantity + quantity
      : previousBalanceQuantity - quantity;

    const totalCostCents = quantity * unitCostCents;

    const balanceValueCents = isEntry
      ? previousBalanceValue + totalCostCents
      : previousBalanceValue - totalCostCents;

    const [entry] = await tx
      .insert(kardex)
      .values({
        companyId,
        movementId,
        movementItemId,
        productId,
        variantId,
        warehouseId,
        lotId: lotId ?? null,
        type,
        reason,
        entryQuantity,
        exitQuantity,
        balanceQuantity,
        unitCostCents,
        totalCostCents,
        balanceValueCents,
      })
      .returning();

    return entry;
  }

  static async getProductHistory(productId: string, companyId: string) {
    return db
      .select({
        ...getTableColumns(kardex),

        movementReferenceNumber: movements.referenceNumber,

        warehouseName: warehouses.name,

        variantName: productVariants.name,
      })
      .from(kardex)
      .innerJoin(movements, eq(kardex.movementId, movements.id))
      .innerJoin(productVariants, eq(kardex.variantId, productVariants.id))
      .innerJoin(warehouses, eq(kardex.warehouseId, warehouses.id))
      .where(
        and(eq(kardex.productId, productId), eq(kardex.companyId, companyId))
      )
      .orderBy(desc(kardex.createdAt));
  }

  static async getWarehouseHistory(warehouseId: string, companyId: string) {
    return db
      .select({
        ...getTableColumns(kardex),

        productName: products.name,

        variantName: productVariants.name,
      })
      .from(kardex)
      .innerJoin(products, eq(kardex.productId, products.id))
      .innerJoin(productVariants, eq(kardex.variantId, productVariants.id))
      .where(
        and(
          eq(kardex.warehouseId, warehouseId),
          eq(kardex.companyId, companyId)
        )
      )
      .orderBy(desc(kardex.createdAt));
  }

  static async getMovementHistory(movementId: string, companyId: string) {
    return db
      .select({
        ...getTableColumns(kardex),

        productName: products.name,

        variantName: productVariants.name,

        warehouseName: warehouses.name,
      })
      .from(kardex)
      .innerJoin(products, eq(kardex.productId, products.id))
      .innerJoin(productVariants, eq(kardex.variantId, productVariants.id))
      .innerJoin(warehouses, eq(kardex.warehouseId, warehouses.id))
      .where(
        and(eq(kardex.movementId, movementId), eq(kardex.companyId, companyId))
      )
      .orderBy(asc(kardex.createdAt));
  }
}
