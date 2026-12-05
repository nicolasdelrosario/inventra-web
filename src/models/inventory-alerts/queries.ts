import { and, eq, gt, lt, sql } from "drizzle-orm";

import { limaCalendarDate } from "@/lib/lima-calendar";
import {
  EXPIRY_WINDOW_DAYS,
  getLotAlertType,
} from "@/models/inventory-alerts/alert-rules";
import { lotCalendarDay } from "@/models/lots/calendar";
import { stockPositionReferences } from "@/models/stocks/position-references";
import { db } from "@/server/db";
import { lots, products, productVariants, stock, warehouses } from "@/server/db/schema";
import { decodeIntegerTotal } from "@/server/db/utils";

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];
type QueryExecutor = Pick<Transaction, "select">;

export function selectLowStockProducts(
  companyId: string,
  { queryDb = db, productId }: { queryDb?: QueryExecutor; productId?: string } = {}
) {
  const references = stockPositionReferences(companyId);
  const positions = queryDb
    .select({ productId: stock.productId, quantity: stock.quantity })
    .from(stock)
    .innerJoin(productVariants, references.variant)
    .innerJoin(warehouses, references.warehouse)
    .where(and(
      eq(stock.companyId, companyId),
      productId ? eq(stock.productId, productId) : undefined
    ))
    .as("valid_stock_positions");
  const quantity = sql`coalesce(sum(${positions.quantity}), 0)`;
  return queryDb
    .select({
      productId: products.id,
      product: products.name,
      sku: products.sku,
      minStock: products.minStock,
      quantity: sql`${quantity}::text`.mapWith(decodeIntegerTotal),
    })
    .from(products)
    .leftJoin(positions, eq(positions.productId, products.id))
    .where(
      and(
        eq(products.companyId, companyId),
        eq(products.isActive, true),
        gt(products.minStock, 0),
        productId ? eq(products.id, productId) : undefined
      )
    )
    .groupBy(products.id, products.name, products.sku, products.minStock)
    .having(sql`${quantity} < ${products.minStock}`);
}

export async function getInventoryAlertConditions(
  companyId: string,
  now: Date,
  queryDb: QueryExecutor = db
) {
  const dateInLima = limaCalendarDate(now);
  const today = lotCalendarDay(dateInLima);
  const expiryLimit = new Date(dateInLima);
  expiryLimit.setUTCDate(expiryLimit.getUTCDate() + EXPIRY_WINDOW_DAYS + 1);

  const lowStock = await selectLowStockProducts(companyId, { queryDb });
  const lotsWithStock = await queryDb
    .select({
      lotId: lots.id,
      productId: products.id,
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
        lt(lots.expirationDate, expiryLimit)
      )
    );

  return [
    ...lowStock.map((row) => ({
      conditionKey: `stock_low:${row.productId}`,
      type: "stock_low" as const,
      productId: row.productId,
      lotId: null,
      quantity: Number(row.quantity),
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
