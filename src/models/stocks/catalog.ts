import { and, eq, exists, gt } from "drizzle-orm";

import { db } from "@/server/db";
import { productVariants, stock, warehouses } from "@/server/db/schema";

export function variantHasStockInWarehouse(companyId: string, warehouseId: string) {
  return exists(db.select({ id: stock.id })
    .from(stock)
    .innerJoin(warehouses, and(eq(warehouses.id, stock.warehouseId), eq(warehouses.companyId, companyId)))
    .where(and(
      eq(stock.companyId, companyId),
      eq(stock.warehouseId, warehouseId),
      eq(stock.productId, productVariants.productId),
      eq(stock.variantId, productVariants.id),
      gt(stock.quantity, 0)
    )));
}
