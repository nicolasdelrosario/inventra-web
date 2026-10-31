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

import { ServiceError } from "@/core/errors";
import { filterColumns } from "@/lib/filter-columns";
import {
  AdjustStockSchema,
  GetStockSchema,
  TransferStockSchema,
} from "@/models/stocks/schemas";
import { db } from "@/server/db";
import {
  products,
  productVariants,
  stock,
  warehouses,
} from "@/server/db/schema";

export abstract class StocksService {
  static async get(companyId: string) {
    return db
      .select({
        ...getTableColumns(stock),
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
    const offset = (input.page - 1) * input.perPage;

    const advancedWhere = filterColumns({
      table: stock,
      filters: input.filters,
      joinOperator: input.joinOperator,
    });

    const where = and(
      eq(stock.companyId, companyId),
      advancedWhere,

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
              ? gte(stock.quantity, input.quantity[0])
              : undefined,
            input.quantity[1]
              ? lte(stock.quantity, input.quantity[1])
              : undefined
          )
        : undefined,

      input.reservedQuantity.length > 0
        ? and(
            input.reservedQuantity[0]
              ? gte(stock.reservedQuantity, input.reservedQuantity[0])
              : undefined,
            input.reservedQuantity[1]
              ? lte(stock.reservedQuantity, input.reservedQuantity[1])
              : undefined
          )
        : undefined
    );

    const columns = getTableColumns(stock);

    const orderBy =
      input.sort.length > 0
        ? input.sort
            .map((item) => {
              const column =
                (item.id as string) === "productName"
                  ? products.name
                  : (item.id as string) === "warehouseName"
                    ? warehouses.name
                    : columns[item.id as keyof typeof columns];

              if (!column) return null;
              return item.desc ? desc(column) : asc(column);
            })
            .filter((v) => v !== null)
        : [desc(stock.createdAt)];

    return db.transaction(async (tx) => {
      const data = await tx
        .select({
          ...getTableColumns(stock),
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
        .limit(input.perPage)
        .offset(offset)
        .where(where)
        .orderBy(...orderBy);

      const total = await tx
        .select({ count: count() })
        .from(stock)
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
        ...getTableColumns(stock),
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

  // static async adjust(data: AdjustStockSchema, companyId: string) {
  //   const [row] = await db
  //     .insert(stock)
  //     .values({ ...data, companyId })
  //     .onConflictDoUpdate({
  //       target: [stock.productId, stock.variantId, stock.warehouseId],
  //       set: {
  //         quantity: data.quantity,
  //         reservedQuantity: data.reservedQuantity,
  //       },
  //     })
  //     .returning();

  //   if (!row) throw new ServiceError("Error al ajustar el stock");

  //   return row;
  // }

  static async adjust(data: AdjustStockSchema, companyId: string) {
    return db.transaction(async (tx) => {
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
        );
      if (!variant) throw new ServiceError("Stock no encontrado");
      if (variant.hasLots) {
        throw new ServiceError(
          "Los productos con lotes deben ajustarse mediante movimientos"
        );
      }

      const [row] = await tx
        .insert(stock)
        .values({ ...data, companyId })
        .onConflictDoUpdate({
          target: [
            stock.companyId,
            stock.productId,
            stock.variantId,
            stock.warehouseId,
          ],
          set: {
            quantity: data.quantity,
            reservedQuantity: data.reservedQuantity,
          },
        })
        .returning();

      if (!row) throw new ServiceError("Error al ajustar el stock");
      return row;
    });
  }

  // static async transfer(data: TransferStockSchema, companyId: string) {
  //   console.log("transfer", data);
  //   const { productId, variantId, fromWarehouseId, toWarehouseId, quantity } =
  //     data;

  //   return db.transaction(async (tx) => {
  //     const [origin] = await tx
  //       .select()
  //       .from(stock)
  //       .where(
  //         and(
  //           eq(stock.companyId, companyId),
  //           eq(stock.productId, productId),
  //           eq(stock.warehouseId, fromWarehouseId),
  //           variantId ? eq(stock.variantId, variantId) : isNull(stock.variantId)
  //         )
  //       );

  //     if (!origin) throw new ServiceError("Stock de origen no encontrado");

  //     const available = origin.quantity - origin.reservedQuantity;
  //     if (available < quantity) {
  //       throw new ServiceError(
  //         `Stock insuficiente. Disponible: ${available}, solicitado: ${quantity}`
  //       );
  //     }

  //     await tx
  //       .update(stock)
  //       .set({
  //         quantity: origin.quantity - quantity,
  //       })
  //       .where(eq(stock.id, origin.id));

  //     await tx
  //       .insert(stock)
  //       .values({
  //         companyId,
  //         productId,
  //         variantId: variantId ?? null,
  //         warehouseId: toWarehouseId,
  //         quantity,
  //         reservedQuantity: 0,
  //       })
  //       .onConflictDoUpdate({
  //         target: [
  //           stock.companyId,
  //           stock.productId,
  //           stock.variantId,
  //           stock.warehouseId,
  //         ],
  //         set: {
  //           quantity: sql`${stock.quantity} + ${quantity}`,
  //         },
  //       });
  //   });
  // }
  //
  static async transfer(data: TransferStockSchema, companyId: string) {
    const { productId, variantId, fromWarehouseId, toWarehouseId, quantity } =
      data;

    return db.transaction(async (tx) => {
      const [variant] = await tx
        .select({ id: productVariants.id, hasLots: products.hasLots })
        .from(productVariants)
        .innerJoin(products, eq(products.id, productVariants.productId))
        .innerJoin(warehouses, eq(warehouses.companyId, companyId))
        .where(
          and(
            eq(productVariants.id, variantId),
            eq(productVariants.companyId, companyId),
            eq(productVariants.productId, productId),
            eq(products.companyId, companyId),
            inArray(warehouses.id, [fromWarehouseId, toWarehouseId])
          )
        );
      const validWarehouses = await tx
        .select({ id: warehouses.id })
        .from(warehouses)
        .where(
          and(
            eq(warehouses.companyId, companyId),
            inArray(warehouses.id, [fromWarehouseId, toWarehouseId])
          )
        );
      if (!variant || validWarehouses.length !== 2)
        throw new ServiceError("Stock no encontrado");
      if (variant.hasLots) {
        throw new ServiceError(
          "Los productos con lotes deben transferirse mediante movimientos"
        );
      }

      const [origin] = await tx
        .select()
        .from(stock)
        .where(
          and(
            eq(stock.companyId, companyId),
            eq(stock.productId, productId),
            eq(stock.variantId, variantId),
            eq(stock.warehouseId, fromWarehouseId)
          )
        );

      if (!origin) throw new ServiceError("Stock de origen no encontrado");

      const available = origin.quantity - origin.reservedQuantity;

      if (available < quantity) {
        throw new ServiceError(
          `Stock insuficiente. Disponible: ${available}, solicitado: ${quantity}`
        );
      }

      await tx
        .update(stock)
        .set({
          quantity: sql`${stock.quantity} - ${quantity}`,
        })
        .where(eq(stock.id, origin.id));

      await tx
        .insert(stock)
        .values({
          companyId,
          productId,
          variantId,
          warehouseId: toWarehouseId,
          quantity,
          reservedQuantity: 0,
        })
        .onConflictDoUpdate({
          target: [
            stock.companyId,
            stock.productId,
            stock.variantId,
            stock.warehouseId,
          ],
          set: {
            quantity: sql`${stock.quantity} + ${quantity}`,
          },
        });
    });
  }
}
