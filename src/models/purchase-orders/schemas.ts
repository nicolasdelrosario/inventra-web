import * as z from "zod";

import {
  purchaseOrderItemSchema,
  purchaseOrderReceiptItemSchema,
} from "@/models/purchase-order-items/schemas";

export const createPurchaseOrderSchema = z.object({
  supplierId: z.uuid(),
  warehouseId: z.uuid(),
  expectedDate: z.coerce.date().transform((date) => {
    const calendarDate = new Date(date);
    calendarDate.setUTCHours(0, 0, 0, 0);
    return calendarDate;
  }).nullable().optional(),
  notes: z.string().nullable().optional(),
  items: z.array(purchaseOrderItemSchema).min(1),
});
export const updatePurchaseOrderSchema = createPurchaseOrderSchema;
export const receivePurchaseOrderSchema = z.object({
  idempotencyKey: z.string().trim().min(1).max(200),
  items: z.array(purchaseOrderReceiptItemSchema).min(1),
});
export type CreatePurchaseOrderSchema = z.infer<
  typeof createPurchaseOrderSchema
>;
export type UpdatePurchaseOrderSchema = z.infer<
  typeof updatePurchaseOrderSchema
>;
export type ReceivePurchaseOrderSchema = z.infer<
  typeof receivePurchaseOrderSchema
>;
