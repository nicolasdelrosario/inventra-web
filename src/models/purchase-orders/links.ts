import { Routes } from "@/core/routes";
import type { PurchaseOrdersSearchParams } from "@/models/purchase-orders/schemas";

export function purchaseOrdersHref(
  { q, status, page, supplierId }: PurchaseOrdersSearchParams,
  pathname: string = Routes.purchaseOrders.path,
  receiptPage = 1
) {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (status) params.set("status", status);
  if (page > 1) params.set("page", String(page));
  if (supplierId !== null) params.set("supplierId", supplierId);
  if (receiptPage > 1) params.set("recepciones", String(receiptPage));
  const query = params.toString();
  return query ? `${pathname}?${query}` : pathname;
}

export function purchaseOrdersBackHref(search: PurchaseOrdersSearchParams) {
  const href = purchaseOrdersHref(search);
  return href === Routes.purchaseOrders.path ? href : `${href}#ordenes`;
}
