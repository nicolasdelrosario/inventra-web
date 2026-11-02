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
    <Shell>
      <main className="mx-auto grid w-full max-w-6xl gap-6 p-4">
        <header>
          <h1 className="text-2xl font-bold">Alertas de inventario</h1>
          <p className="text-muted-foreground">
            Stock bajo y lotes vencidos o próximos a vencer.
          </p>
        </header>
        <InventoryAlertList alerts={alerts} />
      </main>
    </Shell>
  );
}
