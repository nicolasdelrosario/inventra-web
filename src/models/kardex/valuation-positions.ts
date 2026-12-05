import { and, desc, eq, gt, isNotNull, sql } from "drizzle-orm";

import { stockPositionReferences } from "@/models/stocks/position-references";
import { db } from "@/server/db";
import { kardex, products, productVariants, stock, warehouses } from "@/server/db/schema";

export type ValuationIssue = "invalid_position" | "missing_history" | "sequence_mismatch" | "quantity_mismatch" | "unvalued_balance";

export function selectValuationPositions(companyId: string) {
  const references = stockPositionReferences(companyId);
  const validPosition = and(isNotNull(products.id), isNotNull(productVariants.id), isNotNull(warehouses.id));
  const latest = db
    .select({
      sequence: kardex.sequence,
      balanceQuantity: kardex.balanceQuantity,
      balanceValueCents: kardex.balanceValueCents,
    })
    .from(kardex)
    .where(and(
      eq(kardex.companyId, stock.companyId),
      eq(kardex.productId, stock.productId),
      eq(kardex.variantId, stock.variantId),
      eq(kardex.warehouseId, stock.warehouseId),
      isNotNull(kardex.sequence)
    ))
    .orderBy(desc(kardex.sequence))
    .limit(1)
    .as("latest_kardex");

  return db
    .select({
      stockId: stock.id,
      productId: sql<string | null>`${products.id}`.as("product_id"),
      variantId: sql<string | null>`${productVariants.id}`.as("variant_id"),
      warehouseId: sql<string | null>`${warehouses.id}`.as("warehouse_id"),
      productName: sql<string | null>`${products.name}`.as("product_name"),
      variantName: sql<string | null>`${productVariants.name}`.as("variant_name"),
      variantSku: sql<string | null>`${productVariants.sku}`.as("variant_sku"),
      warehouseName: sql<string | null>`${warehouses.name}`.as("warehouse_name"),
      stockQuantity: stock.quantity,
      stockSequence: stock.kardexSequence,
      kardexQuantity: latest.balanceQuantity,
      kardexSequence: latest.sequence,
      balanceValueCents: latest.balanceValueCents,
      issue: sql<ValuationIssue | null>`case
        when not (${validPosition}) then 'invalid_position'
        when ${latest.sequence} is null then 'missing_history'
        when ${latest.sequence} <> ${stock.kardexSequence} then 'sequence_mismatch'
        when ${latest.balanceQuantity} <> ${stock.quantity} then 'quantity_mismatch'
        when ${latest.balanceValueCents} <= 0 then 'unvalued_balance'
      end`.as("valuation_issue"),
    })
    .from(stock)
    .leftJoin(products, references.product)
    .leftJoin(productVariants, and(references.variant, isNotNull(products.id)))
    .leftJoin(warehouses, references.warehouse)
    .leftJoinLateral(latest, validPosition)
    .where(and(eq(stock.companyId, companyId), gt(stock.quantity, 0)));
}
