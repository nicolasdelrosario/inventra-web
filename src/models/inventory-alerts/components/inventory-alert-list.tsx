import Link from "next/link";

import { Routes } from "@/core/routes";
import { MarkAlertReadButton } from "@/models/inventory-alerts/components/mark-alert-read-button";
import { RefreshUnreadAlerts } from "@/models/inventory-alerts/components/notification-link";
import type { InventoryAlertsService } from "@/models/inventory-alerts/mvc/service";
import { formatLotDate } from "@/models/lots/calendar";

type Alerts = Awaited<ReturnType<typeof InventoryAlertsService.list>>;

function getAlertText(alert: Alerts[number]) {
  if (alert.type === "stock_low") {
    return `Stock bajo. ${alert.quantity ?? 0} en existencias (mínimo ${alert.minStock ?? 0}).`;
  }

  const date = formatLotDate(alert.expirationDate);
  const verb = alert.type === "lot_expired" ? "venció" : "vence";
  const units = alert.quantity === 1 ? "unidad" : "unidades";
  const expiry = date ? `${verb} el ${date}` : "sin fecha de vencimiento";
  return `${expiry} (${alert.quantity} ${units}).`;
}

export function InventoryAlertList({
  alerts,
  showReadAll = false,
}: {
  alerts: Alerts;
  showReadAll?: boolean;
}) {
  const unread = showReadAll ? alerts.filter((alert) => !alert.isRead).length : 0;

  return (
    <RefreshUnreadAlerts>
      <div className="grid gap-3">
        {showReadAll && alerts.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p role="status" className="text-sm text-muted-foreground">
              {unread > 0 ? `${unread} sin leer` : "Todas las alertas están leídas"}
            </p>
            {unread > 0 && <MarkAlertReadButton />}
          </div>
        )}
        {alerts.map((alert) => (
          <article
            key={alert.id}
            className="flex flex-wrap items-center justify-between gap-4 rounded-lg border p-4"
          >
            <div className="min-w-0 flex-1 basis-52 space-y-1 wrap-anywhere">
              {alert.lotId ? (
                <p className="font-medium">{alert.productName}</p>
              ) : (
                <Link
                  href={`${Routes.products.path}/${alert.productId}`}
                  className="font-medium underline-offset-4 hover:underline"
                >
                  {alert.productName}
                </Link>
              )}
              <p className="text-sm text-muted-foreground">
                {alert.lotId && (
                  <>
                    <Link
                      href={{ pathname: Routes.batches.path, query: { lotId: alert.lotId } }}
                      className="font-medium text-foreground underline decoration-muted-foreground underline-offset-4 hover:decoration-current"
                    >
                      Lote {alert.lotNumber}
                    </Link>{" "}
                  </>
                )}
                {getAlertText(alert)}
                {alert.type === "stock_low" && (
                  <>
                    {" "}
                    <Link
                      href={{ pathname: Routes.stock.path, query: { stockProductId: alert.productId } }}
                      aria-label={`Ver stock de ${alert.productName}`}
                      className="font-medium text-foreground underline decoration-muted-foreground underline-offset-4 hover:decoration-current"
                    >
                      Ver stock
                    </Link>
                  </>
                )}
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
    </RefreshUnreadAlerts>
  );
}
