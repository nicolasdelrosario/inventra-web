import { and, eq, gt, isNotNull, sql } from "drizzle-orm";

import { limaCalendarDate } from "@/lib/lima-calendar";
import {
  getLotAlertType,
  isStockLow,
} from "@/models/inventory-alerts/alert-rules";
import { lotCalendarDay } from "@/models/lots/calendar";
import { db } from "@/server/db";
import { lots, products, stock } from "@/server/db/schema";

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];
type QueryExecutor = Pick<Transaction, "select">;

export async function getInventoryAlertConditions(
  companyId: string,
  now: Date,
  queryDb: QueryExecutor = db
) {
  const lowStock = await queryDb
    .select({
      productId: products.id,
      productName: products.name,
      quantity: sql`coalesce(sum(${stock.quantity}), 0)`.mapWith(Number),
      minStock: products.minStock,
    })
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
    .groupBy(products.id, products.name, products.minStock);

  const lotsWithStock = await queryDb
    .select({
      lotId: lots.id,
      productId: products.id,
      productName: products.name,
      lotNumber: lots.lotNumber,
      expirationDate: lots.expirationDate,
      quantity: lots.currentQuantity,
    })
    .from(lots)
    .innerJoin(
      products,
      and(eq(products.id, lots.productId), eq(products.companyId, companyId))
    )
    .where(
      and(
        eq(lots.companyId, companyId),
        gt(lots.currentQuantity, 0),
        isNotNull(lots.expirationDate)
      )
    );

  const today = lotCalendarDay(limaCalendarDate(now));
  return [
    ...lowStock
      .filter((row) => isStockLow(row.quantity, row.minStock))
      .map((row) => ({
        conditionKey: `stock_low:${row.productId}`,
        type: "stock_low" as const,
        productId: row.productId,
        lotId: null,
        quantity: row.quantity,
        minStock: row.minStock,
      })),
    ...lotsWithStock.flatMap((lot) => {
      const type = getLotAlertType(lot.expirationDate, today);
      return type
        ? [
            {
              conditionKey: `${type}:${lot.lotId}`,
              type,
              productId: lot.productId,
              lotId: lot.lotId,
              quantity: lot.quantity,
              minStock: null,
            },
          ]
        : [];
    }),
  ];
}
