import { and, asc, count, eq, gt, gte, lt, sql } from "drizzle-orm";

import { db } from "@/server/db";
import {
  kardex,
  movementItems,
  movements,
  products,
  productVariants,
  stock,
  warehouses,
} from "@/server/db/schema";
import { decodeIntegerTotal } from "@/server/db/utils";

export async function getDashboardMetrics(
  companyId: string,
  visible: {
    products: boolean;
    warehouses: boolean;
    lowStock: boolean;
    movementActivity?: boolean;
    stockByWarehouse?: boolean;
    valuation?: boolean;
  },
  now = new Date()
) {
  const start = new Date(now);
  start.setUTCHours(0, 0, 0, 0);
  start.setUTCDate(start.getUTCDate() - 6);
  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + 7);
  const belowMinimum = db
    .select({ id: products.id })
    .from(products)
    .leftJoin(
      stock,
      and(eq(stock.productId, products.id), eq(stock.companyId, companyId))
    )
    .where(
      and(
        eq(products.companyId, companyId),
        eq(products.isActive, true),
        gt(products.minStock, 0)
      )
    )
    .groupBy(products.id, products.minStock)
    .having(sql`coalesce(sum(${stock.quantity}), 0) < ${products.minStock}`)
    .as("below_minimum");

  const [
    productCount,
    warehouseCount,
    lowStockCount,
    movementRows,
    stockByWarehouse,
    valuationRows,
  ] = await Promise.all([
    visible.products
      ? db
          .select({ value: count() })
          .from(products)
          .where(eq(products.companyId, companyId))
      : undefined,
    visible.warehouses
      ? db
          .select({ value: count() })
          .from(warehouses)
          .where(eq(warehouses.companyId, companyId))
      : undefined,
    visible.lowStock
      ? db.select({ value: count() }).from(belowMinimum)
      : undefined,
    visible.movementActivity
      ? db
          .select({
            day: sql<string>`to_char(${movements.createdAt} AT TIME ZONE 'UTC', 'YYYY-MM-DD')`,
            type: movements.type,
            quantity: sql`sum(${movementItems.quantity})::text`.mapWith(decodeIntegerTotal),
          })
          .from(movements)
          .innerJoin(
            movementItems,
            and(
              eq(movementItems.movementId, movements.id),
              eq(movementItems.companyId, companyId)
            )
          )
          .where(
            and(
              eq(movements.companyId, companyId),
              gte(movements.createdAt, start),
              lt(movements.createdAt, end),
              sql`${movements.type} in ('entry', 'exit')`
            )
          )
          .groupBy(sql`1`, movements.type)
      : undefined,
    visible.stockByWarehouse
      ? db
          .select({
            warehouse: warehouses.name,
            variants: count(sql`distinct ${stock.variantId}`),
          })
          .from(stock)
          .innerJoin(
            warehouses,
            and(
              eq(stock.warehouseId, warehouses.id),
              eq(warehouses.companyId, companyId)
            )
          )
          .innerJoin(
            productVariants,
            and(
              eq(stock.variantId, productVariants.id),
              eq(productVariants.companyId, companyId)
            )
          )
          .where(and(eq(stock.companyId, companyId), gt(stock.quantity, 0)))
          .groupBy(warehouses.id, warehouses.name)
          .orderBy(asc(warehouses.name))
      : undefined,
    visible.valuation
      ? db
          .select({
            quantity: stock.quantity,
            sequence: kardex.sequence,
            balanceQuantity: kardex.balanceQuantity,
            balanceValueCents: kardex.balanceValueCents,
          })
          .from(stock)
          .leftJoin(
            kardex,
            and(
              eq(kardex.companyId, stock.companyId),
              eq(kardex.productId, stock.productId),
              eq(kardex.variantId, stock.variantId),
              eq(kardex.warehouseId, stock.warehouseId),
              eq(kardex.sequence, stock.kardexSequence)
            )
          )
          .where(eq(stock.companyId, companyId))
      : undefined,
  ]);

  const activity = movementRows && Array.from({ length: 7 }, (_, index) => {
    const date = new Date(start);
    date.setUTCDate(start.getUTCDate() + index);
    const day = date.toISOString().slice(0, 10);
    return {
      day,
      entry: movementRows.find((row) => row.day === day && row.type === "entry")?.quantity ?? 0,
      exit: movementRows.find((row) => row.day === day && row.type === "exit")?.quantity ?? 0,
    };
  });
  const valuationComplete = valuationRows !== undefined && valuationRows.every(
    (row) => row.quantity <= 0 ||
      (row.sequence !== null && row.balanceQuantity === row.quantity && (row.balanceValueCents ?? 0) > 0)
  );
  const valuationCents = valuationComplete
    ? valuationRows.reduce((total, row) => total + (row.balanceValueCents ?? BigInt(0)), BigInt(0))
    : undefined;

  return {
    products: productCount?.[0]?.value,
    warehouses: warehouseCount?.[0]?.value,
    lowStock: lowStockCount?.[0]?.value,
    activity,
    stockByWarehouse,
    valuationCents,
    valuationComplete,
  };
}
