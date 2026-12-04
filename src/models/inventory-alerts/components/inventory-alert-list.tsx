import Link from "next/link";

import { MarkAlertReadButton } from "@/models/inventory-alerts/components/mark-alert-read-button";
import { InventoryAlertsService } from "@/models/inventory-alerts/mvc/service";
import { formatLotDate } from "@/models/lots/calendar";

type Alerts = Awaited<ReturnType<typeof InventoryAlertsService.list>>;

function getAlertText(alert: Alerts[number]) {
  if (alert.type === "stock_low") {
    return `Stock bajo: ${alert.quantity ?? 0} disponibles; mínimo ${alert.minStock ?? 0}.`;
  }

  const date = formatLotDate(alert.expirationDate) || "sin fecha";
  return alert.type === "lot_expired"
    ? `Lote ${alert.lotNumber} vencido el ${date} (${alert.quantity} unidades).`
    : `Lote ${alert.lotNumber} vence el ${date} (${alert.quantity} unidades).`;
}

export async function InventoryAlertList({ alerts }: { alerts: Alerts }) {
  return (
    <div className="grid gap-3">
      {alerts.map((alert) => (
        <article
          key={alert.id}
          className="flex flex-wrap items-center justify-between gap-4 rounded-lg border p-4"
        >
          <div className="grid gap-1">
            <Link
              href={
                alert.lotId
                  ? "/dashboard/almacenes/lotes"
                  : `/dashboard/inventario/productos/${alert.productId}`
              }
              className="font-medium underline-offset-4 hover:underline"
            >
              {alert.productName}
            </Link>
            <p className="text-sm text-muted-foreground">
              {getAlertText(alert)}
            </p>
            {alert.warehouseName && (
              <p className="text-sm text-muted-foreground">
                Almacén: {alert.warehouseName}
              </p>
            )}
          </div>
          {alert.isRead ? (
            <span className="text-sm text-muted-foreground">Leída</span>
          ) : (
            <MarkAlertReadButton alertId={alert.id} />
          )}
        </article>
      ))}
      {!alerts.length && (
        <p className="rounded-lg border p-6 text-center text-muted-foreground">
          No hay alertas de inventario activas.
        </p>
      )}
    </div>
  );
}
