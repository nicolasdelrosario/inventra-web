import { and, eq, sql } from "drizzle-orm";

import { eligibleLotBalance } from "@/models/lots/availability";
import { db } from "@/server/db";
import { lots, products, productVariants, stock, warehouses } from "@/server/db/schema";

export function selectTransferableQuantity() {
  const unreserved = sql`greatest(coalesce(${stock.quantity}, 0) - coalesce(${stock.reservedQuantity}, 0), 0)`;
  const lotsAvailable = db
    .select({ quantity: sql`coalesce(sum(${lots.currentQuantity}), 0)` })
    .from(lots)
    .where(
      and(
        eq(lots.companyId, products.companyId),
        eq(lots.productId, products.id),
        eq(lots.variantId, productVariants.id),
        eq(lots.warehouseId, warehouses.id),
        eligibleLotBalance()
      )
    );

  return sql`case
    when ${products.id} is null or ${productVariants.id} is null or ${warehouses.id} is null then 0
    when ${products.hasLots} then least(${unreserved}, (${lotsAvailable}))
    else ${unreserved}
  end`.mapWith(Number);
}
