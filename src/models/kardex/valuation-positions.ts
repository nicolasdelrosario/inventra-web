import { and, desc, eq, gt, isNotNull, sql } from "drizzle-orm";

import { db } from "@/server/db";
import { kardex, stock } from "@/server/db/schema";

export type ValuationIssue = "missing_history" | "sequence_mismatch" | "quantity_mismatch" | "unvalued_balance";

export function selectValuationPositions(companyId: string) {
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
      productId: stock.productId,
      variantId: stock.variantId,
      warehouseId: stock.warehouseId,
      stockQuantity: stock.quantity,
      stockSequence: stock.kardexSequence,
      kardexQuantity: latest.balanceQuantity,
      kardexSequence: latest.sequence,
      balanceValueCents: latest.balanceValueCents,
      issue: sql<ValuationIssue | null>`case
        when ${latest.sequence} is null then 'missing_history'
        when ${latest.sequence} <> ${stock.kardexSequence} then 'sequence_mismatch'
        when ${latest.balanceQuantity} <> ${stock.quantity} then 'quantity_mismatch'
        when ${latest.balanceValueCents} <= 0 then 'unvalued_balance'
      end`.as("valuation_issue"),
    })
    .from(stock)
    .leftJoinLateral(latest, sql`true`)
    .where(and(eq(stock.companyId, companyId), gt(stock.quantity, 0)));
}
