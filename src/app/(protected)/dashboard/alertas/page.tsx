import { Shell } from "@/components/shell";
import { verifySession } from "@/lib/dal";
import { Permission } from "@/lib/rbac/permissions";
import { InventoryAlertList } from "@/models/inventory-alerts/components/inventory-alert-list";
import { InventoryAlertsService } from "@/models/inventory-alerts/mvc/service";

export default async function InventoryAlertsPage() {
  const session = await verifySession(Permission.READ_ALERT);
  const alerts = await InventoryAlertsService.list(
    session.companyId,
    session.userId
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
        <InventoryAlertList alerts={alerts} />
      </div>
    </Shell>
  );
}
