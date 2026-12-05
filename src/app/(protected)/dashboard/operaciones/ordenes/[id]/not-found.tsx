import { DetailNotFound } from "@/components/layout/detail-not-found";
import { Routes } from "@/core/routes";

export default function PurchaseOrderNotFound() {
  return <DetailNotFound title="Orden de compra no encontrada" listHref={Routes.purchaseOrders.path} listLabel="Volver a órdenes de compra" />;
}
