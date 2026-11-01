import type { CreatePurchaseOrderSchema } from "@/models/purchase-orders/schemas";

export type PurchaseOrderFormValues = CreatePurchaseOrderSchema;

export type PurchaseOrderFormOptions = {
  suppliers: { id: string; name: string }[];
  warehouses: { id: string; name: string }[];
  variants: {
    id: string;
    productId: string;
    productName: string;
    productHasLots: boolean;
    name: string;
    sku: string;
    costPriceCents: number;
  }[];
};
