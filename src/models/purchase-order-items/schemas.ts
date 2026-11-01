import * as z from "zod";

export const purchaseOrderItemSchema = z.object({
  productId: z.uuid(),
  variantId: z.uuid(),
  orderedQuantity: z.number().int().positive().max(2147483647),
  unitCostCents: z.number().int().nonnegative().max(2147483647),
});

export const purchaseOrderReceiptItemSchema = z.object({
  purchaseOrderItemId: z.uuid(),
  quantity: z.number().int().positive().max(2147483647),
  lotId: z.uuid().nullable().optional(),
});

export type PurchaseOrderItemInput = z.infer<typeof purchaseOrderItemSchema>;
export type PurchaseOrderReceiptItemInput = z.infer<
  typeof purchaseOrderReceiptItemSchema
>;
