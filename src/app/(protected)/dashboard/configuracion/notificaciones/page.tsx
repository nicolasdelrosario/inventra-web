import { Shell } from "@/components/shell";
import { Routes } from "@/core/routes";
import { verifySession } from "@/lib/dal";
import { Permission } from "@/lib/rbac/permissions";
import { InventoryAlertFeed } from "@/models/inventory-alerts/components/inventory-alert-feed";
import { InventoryAlertsService } from "@/models/inventory-alerts/mvc/service";
import { inventoryAlertSearchParamsCache } from "@/models/inventory-alerts/schemas";
import type { SearchParams } from "@/types";

export default async function NotificationsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const session = await verifySession(Permission.READ_NOTIFICATIONS);
  await verifySession(Permission.READ_ALERT);
  const { page, estado, tipo: type } = inventoryAlertSearchParamsCache.parse(await searchParams);
  const unreadOnly = estado === "sin-leer";
  const result = await InventoryAlertsService.listPage(
    session.companyId,
    session.userId,
    { page, unreadOnly, type }
  );

  return (
    <Shell className="min-w-0 px-4 pt-8 sm:px-6 sm:pt-10">
      <div className="mx-auto grid w-full max-w-6xl min-w-0 gap-6">
        <header className="border-b pb-7">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Notificaciones
          </h1>
          <p className="text-muted-foreground">
            Estado de lectura personal para las alertas de inventario.
          </p>
        </header>
        <InventoryAlertFeed path={Routes.notifications.path} result={result} type={type} unreadOnly={unreadOnly} />
      </div>
    </Shell>
  );
}
