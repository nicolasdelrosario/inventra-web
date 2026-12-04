import type { CreatePurchaseOrderSchema } from "@/models/purchase-orders/schemas";

export type PurchaseOrderFormValues = CreatePurchaseOrderSchema;

export type PurchaseOrderFormOptions = {
  suppliers: { id: string; name: string }[];
  warehouses: { id: string; name: string }[];
};
