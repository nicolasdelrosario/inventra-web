import {
  createParser,
  createSearchParamsCache,
  parseAsString,
  parseAsStringEnum,
} from "nuqs/server";
import * as z from "zod";

import { PURCHASE_ORDER_STATUSES } from "@/core/constants";
import { parseAsTablePage } from "@/lib/parsers";
import {
  purchaseOrderItemSchema,
  purchaseOrderReceiptItemSchema,
} from "@/models/purchase-order-items/schemas";

export const PURCHASE_ORDER_SEARCH_MAX_LENGTH = 120;
export const PURCHASE_VARIANT_SEARCH_MAX_LENGTH = 200;

export const purchaseVariantOptionsQuerySchema = z.object({
  q: z.string().trim().max(PURCHASE_VARIANT_SEARCH_MAX_LENGTH)
    .refine((term) => !term.includes("\0")).optional(),
});

export const purchaseOrdersSearchParamsCache = createSearchParamsCache({
  q: createParser({
    parse: (value) => value.trim().slice(0, PURCHASE_ORDER_SEARCH_MAX_LENGTH),
    serialize: String,
  }).withDefault(""),
  status: parseAsStringEnum([...PURCHASE_ORDER_STATUSES]),
  page: parseAsTablePage,
  supplierId: parseAsString,
});

export type PurchaseOrdersSearchParams = Awaited<
  ReturnType<typeof purchaseOrdersSearchParamsCache.parse>
>;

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
export const purchaseOrderCreateKeyHeader = "x-inventra-purchase-order-create-key";
export const purchaseOrderCreateKeyReused = "PURCHASE_ORDER_CREATE_KEY_REUSED";
export const retryablePurchaseOrderSchema = createPurchaseOrderSchema.extend({
  idempotencyKey: z.uuid().toLowerCase(),
});
export const createPurchaseOrderRequestSchema = createPurchaseOrderSchema.extend({
  idempotencyKey: retryablePurchaseOrderSchema.shape.idempotencyKey.optional(),
});
export const purchaseOrderRevisionSchema = z.object({
  expectedUpdatedAt: z.iso.datetime({ precision: 3 }),
});
export type PurchaseOrderTransition = "send" | "cancel";
export const purchaseOrderTransitionHeader = "x-inventra-purchase-order-transition";

export function purchaseOrderTransitionConfirmation(
  id: string,
  action: PurchaseOrderTransition,
  revision: string
) {
  return `${id}:${action}:${revision}`;
}

export const updatePurchaseOrderSchema = createPurchaseOrderSchema.extend(
  purchaseOrderRevisionSchema.shape
);
export const purchaseReceiptRequestHeader = "x-inventra-purchase-receipt-request";
export const receivePurchaseOrderSchema = z.object({
  idempotencyKey: z.string().trim().min(1).max(200),
  items: z.array(purchaseOrderReceiptItemSchema).min(1),
});
export type CreatePurchaseOrderSchema = z.infer<
  typeof createPurchaseOrderSchema
>;
export type RetryablePurchaseOrder = z.infer<typeof retryablePurchaseOrderSchema>;
export type CreatePurchaseOrderRequest = z.infer<typeof createPurchaseOrderRequestSchema>;
export type UpdatePurchaseOrderSchema = z.infer<
  typeof updatePurchaseOrderSchema
>;
export type ReceivePurchaseOrderSchema = z.infer<
  typeof receivePurchaseOrderSchema
>;
