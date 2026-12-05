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

import { MovementReason, MovementType } from "@/core/constants";
import { ServiceError } from "@/core/errors";
import { filterColumns, parseNumericFilter } from "@/lib/filter-columns";
import { idParamsSchema } from "@/lib/schemas";
import { writeAuditEvent } from "@/models/audit/mvc/service";
import { lockDemoSpace } from "@/models/demo/quotas";
import { MovementsService } from "@/models/movements/mvc/service";
import { selectTransferableQuantity } from "@/models/stocks/availability";
import { StockBalanceConflictError } from "@/models/stocks/balance-conflict";
import {
  AdjustStockSchema,
  GetStockSchema,
  StockLocation,
  TransferStockSchema,
} from "@/models/stocks/schemas";
import { db } from "@/server/db";
import {
  products,
  productVariants,
  stock,
  warehouses,
} from "@/server/db/schema";
import { decodeIntegerTotal } from "@/server/db/utils";

const stockResponseColumns = {
  id: stock.id,
  companyId: stock.companyId,
  productId: stock.productId,
  variantId: stock.variantId,
  warehouseId: stock.warehouseId,
  quantity: stock.quantity,
  reservedQuantity: stock.reservedQuantity,
  createdAt: stock.createdAt,
  updatedAt: stock.updatedAt,
};

export abstract class StocksService {
  static async getProductBalance(productId: string, companyId: string) {
    const [balance] = await db
      .select({
        quantity: sql`coalesce(sum(${stock.quantity}), 0)::text`.mapWith(decodeIntegerTotal),
        reservedQuantity: sql`coalesce(sum(${stock.reservedQuantity}), 0)::text`.mapWith(decodeIntegerTotal),
        transferableQuantity: sql`coalesce(sum(${selectTransferableQuantity()}), 0)::text`.mapWith(decodeIntegerTotal),
      })
      .from(stock)
      .innerJoin(products, and(eq(products.id, stock.productId), eq(products.companyId, companyId)))
      .innerJoin(productVariants, and(
        eq(productVariants.id, stock.variantId),
        eq(productVariants.productId, products.id),
        eq(productVariants.companyId, companyId)
      ))
      .innerJoin(warehouses, and(eq(warehouses.id, stock.warehouseId), eq(warehouses.companyId, companyId)))
      .where(and(eq(stock.companyId, companyId), eq(stock.productId, productId)));
    return balance ?? { quantity: 0, reservedQuantity: 0, transferableQuantity: 0 };
  }

  static async getBalance(location: StockLocation, companyId: string) {
    const { productId, variantId, warehouseId } = location;
    const quantity = sql<number>`coalesce(${stock.quantity}, 0)`;
    const reserved = sql<number>`coalesce(${stock.reservedQuantity}, 0)`;
    const [balance] = await db
      .select({
        quantity,
        reservedQuantity: reserved,
        hasLots: products.hasLots,
        transferableQuantity: selectTransferableQuantity(),
      })
      .from(productVariants)
      .innerJoin(products, and(
        eq(products.id, productVariants.productId),
        eq(products.companyId, companyId)
      ))
      .innerJoin(warehouses, and(
        eq(warehouses.id, warehouseId),
        eq(warehouses.companyId, companyId)
      ))
      .leftJoin(stock, and(
        eq(stock.companyId, companyId),
        eq(stock.productId, products.id),
        eq(stock.variantId, productVariants.id),
        eq(stock.warehouseId, warehouses.id)
      ))
      .where(and(
        eq(productVariants.companyId, companyId),
        eq(productVariants.id, variantId),
        eq(products.id, productId)
      ));

    if (!balance) throw new ServiceError("Producto, variante o almacén no encontrado");
    return balance;
  }

  static async get(companyId: string) {
    return db
      .select({
        ...stockResponseColumns,
        productName: products.name,
        productSku: products.sku,
        variantName: productVariants.name,
        warehouseName: warehouses.name,
      })
      .from(stock)
      .leftJoin(
        products,
        and(eq(stock.productId, products.id), eq(products.companyId, companyId))
      )
      .leftJoin(
        productVariants,
        and(
          eq(stock.variantId, productVariants.id),
          eq(productVariants.companyId, companyId),
          eq(productVariants.productId, stock.productId)
        )
      )
      .leftJoin(
        warehouses,
        and(
          eq(stock.warehouseId, warehouses.id),
          eq(warehouses.companyId, companyId)
        )
      )
      .where(eq(stock.companyId, companyId));
  }

  static async getAll(input: GetStockSchema, companyId: string) {
    const selectedStock = input.stockId === null
      ? undefined
      : idParamsSchema.safeParse({ id: input.stockId });
    const selectedProduct = input.stockProductId === null
      ? undefined
      : idParamsSchema.safeParse({ id: input.stockProductId });
    if ((selectedStock && !selectedStock.success) || (selectedProduct && !selectedProduct.success)) {
      return { data: [], pageCount: 0 };
    }

    const offset = (input.page - 1) * input.perPage;
    const available = selectTransferableQuantity().as("available");
    const relatedColumns = {
      productName: products.name,
      productSku: products.sku,
      variantName: productVariants.name,
      warehouseName: warehouses.name,
    };

    const scope = and(
      eq(stock.companyId, companyId),
      selectedStock ? eq(stock.id, selectedStock.data.id) : undefined,
      selectedProduct ? eq(products.id, selectedProduct.data.id) : undefined
    );
    const advancedTable =
      input.filterFlag === "advancedFilters" ||
      input.filterFlag === "commandFilters";
    const where = advancedTable
      ? and(scope, filterColumns({
          table: stock,
          filters: input.filters,
          joinOperator: input.joinOperator,
          relatedColumns,
        }))
      : and(
          scope,

          input.warehouseId.length > 0
            ? inArray(stock.warehouseId, input.warehouseId)
            : undefined,

          input.productId.length > 0
            ? inArray(stock.productId, input.productId)
            : undefined,

          input.variantId.length > 0
            ? inArray(stock.variantId, input.variantId)
            : undefined,

          input.quantity.length > 0
            ? and(
                input.quantity[0]
                  ? gte(
                      stock.quantity,
                      parseNumericFilter(input.quantity[0], false)
                    )
                  : undefined,
                input.quantity[1]
                  ? lte(
                      stock.quantity,
                      parseNumericFilter(input.quantity[1], false)
                    )
                  : undefined
              )
            : undefined,

          input.reservedQuantity.length > 0
            ? and(
                input.reservedQuantity[0]
                  ? gte(
                      stock.reservedQuantity,
                      parseNumericFilter(input.reservedQuantity[0], false)
                    )
                  : undefined,
                input.reservedQuantity[1]
                  ? lte(
                      stock.reservedQuantity,
                      parseNumericFilter(input.reservedQuantity[1], false)
                    )
                  : undefined
              )
            : undefined
        );

    const sortColumns = {
      ...getTableColumns(stock),
      ...relatedColumns,
      productId: products.name,
      warehouseId: warehouses.name,
      available,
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
        : [desc(stock.createdAt)];

    return db.transaction(async (tx) => {
      const data = await tx
        .select({
          ...stockResponseColumns,
          ...relatedColumns,
          available,
        })
        .from(stock)
        .leftJoin(
          products,
          and(
            eq(stock.productId, products.id),
            eq(products.companyId, companyId)
          )
        )
        .leftJoin(
          productVariants,
          and(
            eq(stock.variantId, productVariants.id),
            eq(productVariants.companyId, companyId),
            eq(productVariants.productId, stock.productId)
          )
        )
        .leftJoin(
          warehouses,
          and(
            eq(stock.warehouseId, warehouses.id),
            eq(warehouses.companyId, companyId)
          )
        )
        .limit(input.perPage)
        .offset(offset)
        .where(where)
        .orderBy(...orderBy, asc(stock.id));

      const total = await tx
        .select({ count: count() })
        .from(stock)
        .leftJoin(
          products,
          and(
            eq(stock.productId, products.id),
            eq(products.companyId, companyId)
          )
        )
        .leftJoin(
          productVariants,
          and(
            eq(stock.variantId, productVariants.id),
            eq(productVariants.companyId, companyId),
            eq(productVariants.productId, stock.productId)
          )
        )
        .leftJoin(
          warehouses,
          and(
            eq(stock.warehouseId, warehouses.id),
            eq(warehouses.companyId, companyId)
          )
        )
        .where(where)
        .then((res) => res[0]?.count ?? 0);

      return {
        data,
        pageCount: Math.ceil(total / input.perPage),
      };
    });
  }

  static async getById(id: string, companyId: string) {
    const [row] = await db
      .select({
        ...stockResponseColumns,
        productName: products.name,
        productSku: products.sku,
        variantName: productVariants.name,
        warehouseName: warehouses.name,
      })
      .from(stock)
      .leftJoin(
        products,
        and(eq(stock.productId, products.id), eq(products.companyId, companyId))
      )
      .leftJoin(
        productVariants,
        and(
          eq(stock.variantId, productVariants.id),
          eq(productVariants.companyId, companyId),
          eq(productVariants.productId, stock.productId)
        )
      )
      .leftJoin(
        warehouses,
        and(
          eq(stock.warehouseId, warehouses.id),
          eq(warehouses.companyId, companyId)
        )
      )
      .where(and(eq(stock.id, id), eq(stock.companyId, companyId)));

    if (!row) throw new ServiceError("Stock no encontrado");

    return row;
  }

  static async adjust(
    data: AdjustStockSchema,
    companyId: string,
    userId: string
  ) {
    return db.transaction(async (tx) => {
      // Match the lock order used by movements before reading the adjustment baseline.
      await lockDemoSpace(tx, companyId);
      const [variant] = await tx
        .select({ id: productVariants.id, hasLots: products.hasLots })
        .from(productVariants)
        .innerJoin(products, eq(products.id, productVariants.productId))
        .innerJoin(warehouses, eq(warehouses.id, data.warehouseId))
        .where(
          and(
            eq(productVariants.id, data.variantId),
            eq(productVariants.companyId, companyId),
            eq(productVariants.productId, data.productId),
            eq(products.companyId, companyId),
            eq(warehouses.companyId, companyId)
          )
        )
        .for("update", { of: products });
      if (!variant) throw new ServiceError("Stock no encontrado");
      if (variant.hasLots) {
        throw new ServiceError(
          "Los productos con lotes deben ajustarse mediante movimientos"
        );
      }

      await tx
        .insert(stock)
        .values({
          companyId,
          productId: data.productId,
          variantId: data.variantId,
          warehouseId: data.warehouseId,
          quantity: 0,
        })
        .onConflictDoNothing({
          target: [
            stock.companyId,
            stock.productId,
            stock.variantId,
            stock.warehouseId,
          ],
        });
      const [current] = await tx
        .select()
        .from(stock)
        .where(
          and(
            eq(stock.companyId, companyId),
            eq(stock.productId, data.productId),
            eq(stock.variantId, data.variantId),
            eq(stock.warehouseId, data.warehouseId)
          )
        )
        .for("update");
      if (!current) throw new ServiceError("Stock no encontrado");
      if (data.expectedBalance && (
        data.expectedBalance.quantity !== current.quantity ||
        data.expectedBalance.reservedQuantity !== current.reservedQuantity
      )) {
        throw new StockBalanceConflictError();
      }
      if (current.reservedQuantity > current.quantity) {
        throw new ServiceError("El stock reservado supera el stock disponible");
      }
      if (data.reservedQuantity > data.quantity) {
        throw new ServiceError(
          "El stock reservado no puede superar la cantidad"
        );
      }

      const delta = data.quantity - current.quantity;
      if (delta === 0 && data.reservedQuantity === current.reservedQuantity) {
        return current;
      }
      if (delta < 0 && -delta > current.quantity - current.reservedQuantity) {
        throw new ServiceError("No se puede reducir stock reservado");
      }
      if (delta !== 0) {
        await MovementsService.createInTransaction(
          tx,
          {
            type: delta > 0 ? MovementType.ENTRY : MovementType.EXIT,
            reason: MovementReason.ADJUSTMENT,
            warehouseOriginId: delta < 0 ? data.warehouseId : null,
            warehouseDestinationId: delta > 0 ? data.warehouseId : null,
            items: [
              {
                productId: data.productId,
                variantId: data.variantId,
                quantity: Math.abs(delta),
              },
            ],
          },
          companyId,
          userId,
          { allowInactiveInbound: true }
        );
      }

      const [row] = await tx
        .update(stock)
        .set({ reservedQuantity: data.reservedQuantity })
        .where(eq(stock.id, current.id))
        .returning();
      if (!row) throw new ServiceError("Error al ajustar el stock");
      if (row.reservedQuantity !== current.reservedQuantity) {
        await writeAuditEvent({
          tx,
          companyId,
          actor: { type: "user", id: userId },
          action: "update",
          entityType: "stock",
          entityId: row.id,
          before: current,
          after: row,
        });
      }
      return row;
    });
  }

  static async transfer(
    data: TransferStockSchema,
    companyId: string,
    userId: string
  ) {
    const { productId, variantId, fromWarehouseId, toWarehouseId, quantity } =
      data;
    return MovementsService.create(
      {
        type: MovementType.TRANSFER,
        reason: MovementReason.MANUAL,
        warehouseOriginId: fromWarehouseId,
        warehouseDestinationId: toWarehouseId,
        items: [{ productId, variantId, quantity }],
      },
      companyId,
      userId
    );
  }
}
