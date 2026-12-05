import Link from "next/link";

import { Routes } from "@/core/routes";
import { formatDateTime } from "@/lib/format";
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
  emptyMessage = "No hay alertas de inventario activas.",
}: {
  alerts: Alerts;
  emptyMessage?: string;
}) {
  return (
    <RefreshUnreadAlerts>
      {alerts.length > 0 ? (
        <ul role="list" aria-label="Alertas activas" className="divide-y border-y">
          {alerts.map((alert) => {
            const contextId = `alert-context-${alert.id}`;
            const lastTriggeredAt = alert.lastTriggeredAt.toISOString();
            return (
              <li
                key={alert.id}
                className="flex flex-wrap items-center justify-between gap-3 px-1 py-3"
              >
                <div id={contextId} className="min-w-0 flex-1 basis-52 space-y-1 wrap-anywhere">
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
                  <time dateTime={lastTriggeredAt} className="block text-xs text-muted-foreground">
                    Activada el {formatDateTime(alert.lastTriggeredAt)}
                  </time>
                </div>
                {alert.isRead ? (
                  <span className="text-sm text-muted-foreground">Leída</span>
                ) : (
                  <MarkAlertReadButton alert={{ id: alert.id, lastTriggeredAt, contextId }} />
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="border-y px-1 py-5 text-sm text-muted-foreground">
          {emptyMessage}
        </p>
      )}
    </RefreshUnreadAlerts>
  );
}
