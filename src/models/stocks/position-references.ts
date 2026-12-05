import { and, eq } from "drizzle-orm";

import { products, productVariants, stock, warehouses } from "@/server/db/schema";

export function stockPositionReferences(companyId: string) {
  return {
    product: and(eq(products.id, stock.productId), eq(products.companyId, companyId)),
    variant: and(
      eq(productVariants.id, stock.variantId),
      eq(productVariants.productId, stock.productId),
      eq(productVariants.companyId, companyId)
    ),
    warehouse: and(eq(warehouses.id, stock.warehouseId), eq(warehouses.companyId, companyId)),
  };
}
