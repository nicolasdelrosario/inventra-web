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
  sql,
} from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";

import { MovementType } from "@/core/constants";
import { ServiceError } from "@/core/errors";
import { filterColumns } from "@/lib/filter-columns";
import { solesToCents } from "@/lib/money";
import { KardexService } from "@/models/kardex/mvc/service";
import {
  CreateMovementSchema,
  GetMovementsSchema,
} from "@/models/movements/schemas";
import { db } from "@/server/db";
import {
  lots,
  movementItems,
  movements,
  products,
  productVariants,
  stock,
  users,
  warehouses,
} from "@/server/db/schema";

type DbTransaction = Parameters<Parameters<typeof db.transaction>[0]>[0];
const warehouseOrigin = alias(warehouses, "warehouse_origin");
const warehouseDestination = alias(warehouses, "warehouse_destination");

export abstract class MovementsService {
  static async get(companyId: string) {
    return db
      .select()
      .from(movements)
      .where(eq(movements.companyId, companyId));
  }

  static async getAll(input: GetMovementsSchema, companyId: string) {
    const offset = (input.page - 1) * input.perPage;

    const advancedTable =
      input.filterFlag === "advancedFilters" ||
      input.filterFlag === "commandFilters";

    const advancedWhere = filterColumns({
      table: movements,
      filters: input.filters,
      joinOperator: input.joinOperator,
    });

    const where = advancedTable
      ? and(eq(movements.companyId, companyId), advancedWhere)
      : and(
          eq(movements.companyId, companyId),

          input.type.length > 0
            ? inArray(movements.type, input.type)
            : undefined,

          input.reason.length > 0
            ? inArray(movements.reason, input.reason)
            : undefined,

          input.referenceNumber
            ? eq(movements.referenceNumber, input.referenceNumber)
            : undefined,

          input.warehouseOriginId.length > 0
            ? inArray(movements.warehouseOriginId, input.warehouseOriginId)
            : undefined,

          input.warehouseDestinationId.length > 0
            ? inArray(
                movements.warehouseDestinationId,
                input.warehouseDestinationId
              )
            : undefined,

          input.responsibleUserId.length > 0
            ? inArray(movements.responsibleUserId, input.responsibleUserId)
            : undefined,

          input.createdAt.length > 0
            ? and(
                input.createdAt[0]
                  ? gte(
                      movements.createdAt,
                      (() => {
                        const date = new Date(input.createdAt[0]);
                        date.setHours(0, 0, 0, 0);
                        return date;
                      })()
                    )
                  : undefined,

                input.createdAt[1]
                  ? lte(
                      movements.createdAt,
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

    const columns = getTableColumns(movements);

    const orderBy =
      input.sort.length > 0
        ? input.sort
            .map((item) => {
              const sortId = String(item.id);

              const column =
                sortId === "warehouseOriginName"
                  ? warehouseOrigin.name
                  : sortId === "warehouseDestinationName"
                    ? warehouseDestination.name
                    : sortId === "responsibleUserName"
                      ? users.name
                      : columns[sortId as keyof typeof columns];

              if (!column) return null;

              return item.desc ? desc(column) : asc(column);
            })
            .filter((v) => v !== null)
        : [desc(movements.createdAt)];

    return db.transaction(async (tx) => {
      const data = await tx
        .select({
          ...getTableColumns(movements),

          warehouseOriginName: warehouseOrigin.name,
          warehouseDestinationName: warehouseDestination.name,

          responsibleUserName: users.name,
          responsibleUserLastName: users.paternalLastName,
          responsibleUserEmail: users.email,
          responsibleUserAvatar: users.avatar,
        })
        .from(movements)
        .leftJoin(
          warehouseOrigin,
          eq(movements.warehouseOriginId, warehouseOrigin.id)
        )
        .leftJoin(
          warehouseDestination,
          eq(movements.warehouseDestinationId, warehouseDestination.id)
        )
        .leftJoin(users, eq(movements.responsibleUserId, users.id))
        .where(where)
        .orderBy(...orderBy)
        .limit(input.perPage)
        .offset(offset);

      const total = await tx
        .select({
          count: count(),
        })
        .from(movements)
        .where(where)
        .then((res) => res[0]?.count ?? 0);

      return {
        data,
        pageCount: Math.ceil(total / input.perPage),
      };
    });
  }

  static async getById(id: string, companyId: string) {
    const [movement] = await db
      .select({
        ...getTableColumns(movements),
        warehouseOriginName: warehouseOrigin.name,
        warehouseDestinationName: warehouseDestination.name,
        userName: users.name,
      })
      .from(movements)
      .leftJoin(
        warehouseOrigin,
        eq(movements.warehouseOriginId, warehouseOrigin.id)
      )
      .leftJoin(
        warehouseDestination,
        eq(movements.warehouseDestinationId, warehouseDestination.id)
      )
      .leftJoin(users, eq(movements.responsibleUserId, users.id))
      .where(and(eq(movements.id, id), eq(movements.companyId, companyId)));

    if (!movement) {
      throw new ServiceError("Movimiento no encontrado");
    }

    const items = await db
      .select({
        ...getTableColumns(movementItems),
        productName: products.name,
        variantName: productVariants.name,
        lotNumber: lots.lotNumber,
      })
      .from(movementItems)
      .innerJoin(products, eq(movementItems.productId, products.id))
      .innerJoin(
        productVariants,
        eq(movementItems.variantId, productVariants.id)
      )
      .leftJoin(lots, eq(movementItems.lotId, lots.id))
      .where(eq(movementItems.movementId, id));

    return {
      ...movement,
      items,
    };
  }

  static async create(
    data: CreateMovementSchema,
    companyId: string,
    userId: string
  ) {
    return db.transaction(async (tx) => {
      const [movement] = await tx
        .insert(movements)
        .values({
          companyId,
          responsibleUserId: userId,
          type: data.type,
          reason: data.reason,
          referenceNumber: data.referenceNumber,
          notes: data.notes,
          warehouseOriginId: data.warehouseOriginId,
          warehouseDestinationId: data.warehouseDestinationId,
        })
        .returning();

      if (!movement) {
        throw new ServiceError("Error al crear movimiento");
      }

      for (const item of data.items) {
        const unitCostCents =
          item.unitCostCents != null ? solesToCents(item.unitCostCents) : 0;

        const [movementItem] = await tx
          .insert(movementItems)
          .values({
            companyId,
            movementId: movement.id,
            productId: item.productId,
            variantId: item.variantId,
            lotId: item.lotId,
            quantity: item.quantity,
            unitCostCents,
          })
          .returning();

        if (!movementItem) {
          throw new ServiceError("Error al crear item de movimiento");
        }

        if (movement.type === MovementType.ENTRY) {
          await this.updateStockAndLot(
            tx,
            companyId,
            item.productId,
            item.variantId,
            movement.warehouseDestinationId!,
            item.quantity,
            item.lotId ?? null,
            "increase"
          );

          await KardexService.createEntry(tx, {
            companyId,
            movementId: movement.id,
            movementItemId: movementItem.id,
            productId: item.productId,
            variantId: item.variantId,
            warehouseId: movement.warehouseDestinationId!,
            lotId: item.lotId,
            type: movement.type,
            reason: movement.reason,
            quantity: item.quantity,
            unitCostCents,
            isEntry: true,
          });
        }

        if (movement.type === MovementType.EXIT) {
          await this.updateStockAndLot(
            tx,
            companyId,
            item.productId,
            item.variantId,
            movement.warehouseOriginId!,
            item.quantity,
            item.lotId ?? null,
            "decrease"
          );

          await KardexService.createEntry(tx, {
            companyId,
            movementId: movement.id,
            movementItemId: movementItem.id,
            productId: item.productId,
            variantId: item.variantId,
            warehouseId: movement.warehouseOriginId!,
            lotId: item.lotId,
            type: movement.type,
            reason: movement.reason,
            quantity: item.quantity,
            unitCostCents,
            isEntry: false,
          });
        }

        if (movement.type === MovementType.TRANSFER) {
          await this.updateStockAndLot(
            tx,
            companyId,
            item.productId,
            item.variantId,
            movement.warehouseOriginId!,
            item.quantity,
            item.lotId ?? null,
            "decrease"
          );

          await this.updateStockAndLot(
            tx,
            companyId,
            item.productId,
            item.variantId,
            movement.warehouseDestinationId!,
            item.quantity,
            item.lotId ?? null,
            "increase"
          );

          await KardexService.createEntry(tx, {
            companyId,
            movementId: movement.id,
            movementItemId: movementItem.id,
            productId: item.productId,
            variantId: item.variantId,
            warehouseId: movement.warehouseOriginId!,
            lotId: item.lotId,
            type: movement.type,
            reason: movement.reason,
            quantity: item.quantity,
            unitCostCents,
            isEntry: false,
          });

          await KardexService.createEntry(tx, {
            companyId,
            movementId: movement.id,
            movementItemId: movementItem.id,
            productId: item.productId,
            variantId: item.variantId,
            warehouseId: movement.warehouseDestinationId!,
            lotId: item.lotId,
            type: movement.type,
            reason: movement.reason,
            quantity: item.quantity,
            unitCostCents,
            isEntry: true,
          });
        }
      }

      return movement;
    });
  }

  private static async updateStockAndLot(
    tx: DbTransaction,
    companyId: string,
    productId: string,
    variantId: string,
    warehouseId: string,
    quantity: number,
    lotId: string | null,
    action: "increase" | "decrease"
  ) {
    const qtyChange = action === "increase" ? quantity : -quantity;

    const [existingStock] = await tx
      .select()
      .from(stock)
      .where(
        and(
          eq(stock.companyId, companyId),
          eq(stock.productId, productId),
          eq(stock.variantId, variantId),
          eq(stock.warehouseId, warehouseId)
        )
      );

    const currentStock = existingStock?.quantity ?? 0;

    if (action === "decrease" && currentStock < quantity) {
      throw new ServiceError("Stock insuficiente");
    }

    await tx
      .insert(stock)
      .values({
        companyId,
        productId,
        variantId,
        warehouseId,
        quantity: action === "increase" ? quantity : 0,
      })
      .onConflictDoUpdate({
        target: [
          stock.companyId,
          stock.productId,
          stock.variantId,
          stock.warehouseId,
        ],

        set: {
          quantity: sql`${stock.quantity} + ${qtyChange}`,
        },
      });

    if (lotId) {
      const [lot] = await tx
        .select()
        .from(lots)
        .where(
          and(
            eq(lots.id, lotId),

            eq(lots.companyId, companyId)
          )
        );

      if (!lot) {
        throw new ServiceError("Lote no encontrado");
      }

      if (lot.warehouseId !== warehouseId) {
        throw new ServiceError("El lote no pertenece al almacén");
      }

      if (action === "decrease" && lot.currentQuantity < quantity) {
        throw new ServiceError("Stock insuficiente en lote");
      }

      await tx
        .update(lots)
        .set({
          currentQuantity: sql`${lots.currentQuantity} + ${qtyChange}`,
        })
        .where(eq(lots.id, lotId));
    }
  }
}
