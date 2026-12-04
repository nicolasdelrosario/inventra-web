import * as z from "zod";

import { SOLES_AMOUNT_PATTERN, solesToCents } from "@/lib/money";

const MAX_COST_MESSAGE = "El costo no puede superar S/ 21,474,836.47.";

export const purchaseOrderItemSchema = z.object({
  productId: z.uuid(),
  variantId: z.uuid(),
  orderedQuantity: z.number().int().positive().max(2147483647),
  unitCostCents: z
    .number()
    .int()
    .nonnegative()
    .max(2147483647, { error: MAX_COST_MESSAGE }),
});

export const purchaseOrderCostInSolesSchema = z
  .string()
  .trim()
  .regex(SOLES_AMOUNT_PATTERN, {
    error: "Ingresa un costo en soles con hasta dos decimales.",
  })
  .refine((value) => Number.isFinite(Number(value.replace(",", "."))), {
    error: MAX_COST_MESSAGE,
  })
  .transform(solesToCents)
  .pipe(purchaseOrderItemSchema.shape.unitCostCents);

export const purchaseOrderReceiptItemSchema = z.object({
  purchaseOrderItemId: z.uuid(),
  quantity: z.number().int().positive().max(2147483647),
  lotId: z.uuid().nullable().optional(),
});

export type PurchaseOrderItemInput = z.infer<typeof purchaseOrderItemSchema>;
export type PurchaseOrderReceiptItemInput = z.infer<
  typeof purchaseOrderReceiptItemSchema
>;
