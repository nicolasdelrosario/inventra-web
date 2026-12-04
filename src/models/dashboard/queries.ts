import { and, count, eq, gt, sql } from "drizzle-orm";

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
  }
) {
  const [productCount, warehouseCount, lowStockCount] = await Promise.all([
    visible.products
      ? db
          .select({ value: count() })
          .from(products)
          .where(eq(products.companyId, companyId))
      : Promise.resolve(undefined),
    visible.warehouses
      ? db
          .select({ value: count() })
          .from(warehouses)
          .where(eq(warehouses.companyId, companyId))
      : Promise.resolve(undefined),
    visible.lowStock
      ? db
          .select({ value: count() })
          .from(products)
          .leftJoin(
            stock,
            and(
              eq(stock.productId, products.id),
              eq(stock.companyId, companyId)
            )
          )
          .where(
            and(
              eq(products.companyId, companyId),
              eq(products.isActive, true),
              gt(products.minStock, 0)
            )
          )
          .groupBy(products.id, products.minStock)
          .having(
            sql`coalesce(sum(${stock.quantity}), 0) < ${products.minStock}`
          )
      : Promise.resolve(undefined),
  ]);

  const start = new Date();
  start.setUTCHours(0, 0, 0, 0);
  start.setUTCDate(start.getUTCDate() - 6);
  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + 7);
  const movementRows = visible.movementActivity
    ? await db
        .select({
          day: sql<string>`to_char(date_trunc('day', ${movements.createdAt} AT TIME ZONE 'UTC'), 'YYYY-MM-DD')`,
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
            sql`${movements.createdAt} >= ${start}`,
            sql`${movements.createdAt} < ${end}`,
            sql`${movements.type} in ('entry', 'exit')`
          )
        )
        .groupBy(sql`1`, movements.type)
    : [];
  const days = Array.from({ length: 7 }, (_, index) => {
    const day = new Date(start);
    day.setUTCDate(start.getUTCDate() + index);
    return day.toISOString().slice(0, 10);
  });
  const activity = days.map((day) => ({
    day,
    entry: movementRows.find((row) => row.day === day && row.type === "entry")?.quantity ?? 0,
    exit: movementRows.find((row) => row.day === day && row.type === "exit")?.quantity ?? 0,
  }));
  const stockByWarehouse = visible.stockByWarehouse
    ? await db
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
    : [];
  const valuationRows = visible.valuation ? await db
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
        sql`${kardex.sequence} = ${stock.kardexSequence}`
      )
    )
    .where(eq(stock.companyId, companyId)) : [];
  const valuationComplete = visible.valuation === true && valuationRows.every(
    (row) => row.quantity <= 0 ||
      (row.sequence !== null && row.balanceQuantity === row.quantity && (row.balanceValueCents ?? 0) > 0)
  );
  const valuationCents = valuationComplete
    ? valuationRows.reduce((total, row) => total + (row.balanceValueCents ?? BigInt(0)), BigInt(0))
    : undefined;

  return {
    products: productCount?.[0]?.value,
    warehouses: warehouseCount?.[0]?.value,
    lowStock: lowStockCount?.length,
    activity: visible.movementActivity ? activity : undefined,
    stockByWarehouse: visible.stockByWarehouse ? stockByWarehouse : undefined,
    valuationCents,
    valuationComplete,
  };
}
