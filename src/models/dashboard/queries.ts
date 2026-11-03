import { and, count, eq, gt, sql } from "drizzle-orm";

import { db } from "@/server/db";
import { products, stock, warehouses } from "@/server/db/schema";

export async function getDashboardMetrics(
  companyId: string,
  visible: {
    products: boolean;
    warehouses: boolean;
    lowStock: boolean;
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

  return {
    products: productCount?.[0]?.value,
    warehouses: warehouseCount?.[0]?.value,
    lowStock: lowStockCount?.length,
  };
}
