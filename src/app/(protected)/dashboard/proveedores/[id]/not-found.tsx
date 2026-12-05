import { DetailNotFound } from "@/components/layout/detail-not-found";
import { Routes } from "@/core/routes";

export default function SupplierNotFound() {
  return <DetailNotFound title="Proveedor no encontrado" listHref={Routes.suppliers.path} listLabel="Volver a proveedores" />;
}
