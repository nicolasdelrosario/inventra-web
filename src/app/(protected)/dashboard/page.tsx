import Link from "next/link";

import { Button } from "@/components/ui/button";
import { verifySession } from "@/lib/dal";
import { Permission } from "@/lib/rbac/permissions";
import { hasPermission } from "@/lib/rbac/roles";
import { InventoryAlertList } from "@/models/inventory-alerts/components/inventory-alert-list";
import { InventoryAlertsService } from "@/models/inventory-alerts/mvc/service";

export default async function Page() {
  const session = await verifySession();
  const alerts = hasPermission(session.role, Permission.READ_ALERT)
    ? await InventoryAlertsService.list(session.companyId, session.userId)
    : [];

  return (
    <main className="mx-auto grid w-full max-w-6xl gap-6 p-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Resumen</h1>
          <p className="text-muted-foreground">
            Alertas que requieren atención.
          </p>
        </div>
        <Button asChild variant="outline">
          <Link href="/dashboard/alertas">Ver todas las alertas</Link>
        </Button>
      </header>
      <InventoryAlertList alerts={alerts.slice(0, 5)} />
    </main>
  );
}
