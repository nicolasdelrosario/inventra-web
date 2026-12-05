import { DetailNotFound } from "@/components/layout/detail-not-found";
import { Routes } from "@/core/routes";

export default function MovementNotFound() {
  return <DetailNotFound title="Movimiento no encontrado" listHref={Routes.movements.path} listLabel="Volver a movimientos" />;
}
