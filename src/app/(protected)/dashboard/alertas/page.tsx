import { Shell } from "@/components/shell";
import { Routes } from "@/core/routes";
import { verifySession } from "@/lib/dal";
import { Permission } from "@/lib/rbac/permissions";
import { InventoryAlertFeed } from "@/models/inventory-alerts/components/inventory-alert-feed";
import { InventoryAlertsService } from "@/models/inventory-alerts/mvc/service";
import { inventoryAlertSearchParamsCache } from "@/models/inventory-alerts/schemas";
import type { SearchParams } from "@/types";

export default async function InventoryAlertsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const session = await verifySession(Permission.READ_ALERT);
  const { page, tipo: type } = inventoryAlertSearchParamsCache.parse(await searchParams);
  const result = await InventoryAlertsService.listPage(
    session.companyId,
    session.userId,
    { page, type }
  );

  return (
    <Shell className="min-w-0 px-4 pt-8 sm:px-6 sm:pt-10">
      <div className="mx-auto grid w-full max-w-6xl min-w-0 gap-6">
        <header className="border-b pb-7">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Alertas de inventario</h1>
          <p className="text-muted-foreground">
            Stock bajo y lotes vencidos o próximos a vencer.
          </p>
        </header>
        <InventoryAlertFeed path={Routes.alerts.path} result={result} type={type} />
      </div>
    </Shell>
  );
}
