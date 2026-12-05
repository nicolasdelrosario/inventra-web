import { DetailNotFound } from "@/components/layout/detail-not-found";
import { Routes } from "@/core/routes";

export default function ProductNotFound() {
  return <DetailNotFound title="Producto no encontrado" listHref={Routes.products.path} listLabel="Volver a productos" />;
}
