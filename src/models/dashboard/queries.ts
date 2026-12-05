import { count, eq, sql } from "drizzle-orm";

import { selectLowStockProducts } from "@/models/inventory-alerts/queries";
import { selectValuationPositions } from "@/models/kardex/valuation-positions";
import { getMovementReportActivity, getStockReportWarehouseCounts } from "@/models/reports/queries";
import { db } from "@/server/db";
import { products, warehouses } from "@/server/db/schema";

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
  const valuationPositions = visible.valuation
    ? selectValuationPositions(companyId).as("valuation_positions")
    : undefined;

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
      ? db.select({ value: count() }).from(selectLowStockProducts(companyId).as("below_minimum"))
      : undefined,
    visible.movementActivity
      ? getMovementReportActivity(companyId, start, end)
      : undefined,
    visible.stockByWarehouse
      ? getStockReportWarehouseCounts(companyId)
      : undefined,
    valuationPositions
      ? db
          .select({
            complete: sql<boolean>`coalesce(bool_and(${valuationPositions.issue} is null), true)`,
            cents: sql<string>`coalesce(sum(${valuationPositions.balanceValueCents}), 0)::text`,
            invalidPositions: sql<boolean>`coalesce(bool_or(${valuationPositions.issue} = 'invalid_position'), false)`,
            costOrHistory: sql<boolean>`coalesce(bool_or(${valuationPositions.issue} <> 'invalid_position'), false)`,
          })
          .from(valuationPositions)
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
  const valuation = valuationRows?.[0];

  return {
    products: productCount?.[0]?.value,
    warehouses: warehouseCount?.[0]?.value,
    lowStock: lowStockCount?.[0]?.value,
    activity,
    stockByWarehouse,
    valuationCents: valuation?.complete ? BigInt(valuation.cents) : undefined,
    valuationComplete: valuation?.complete ?? false,
    valuationIssues: valuation && { invalidPositions: valuation.invalidPositions, costOrHistory: valuation.costOrHistory },
  };
}
