import { redirect } from "next/navigation";

import { Shell } from "@/components/shell";
import { Routes } from "@/core/routes";
import { verifySession } from "@/lib/dal";
import { Permission } from "@/lib/rbac/permissions";
import { hasPermission } from "@/lib/rbac/roles";
import { InventoryAlertList } from "@/models/inventory-alerts/components/inventory-alert-list";
import { InventoryAlertsService } from "@/models/inventory-alerts/mvc/service";

export default async function NotificationsPage() {
  const session = await verifySession(Permission.READ_NOTIFICATIONS);
  if (!hasPermission(session.role, Permission.READ_ALERT))
    redirect(Routes.login.path);
  const alerts = await InventoryAlertsService.list(
    session.companyId,
    session.userId
  );

  return (
    <Shell>
      <main className="mx-auto grid w-full max-w-6xl gap-6 p-4">
        <header>
          <h1 className="text-2xl font-bold">Notificaciones</h1>
          <p className="text-muted-foreground">
            Estado de lectura personal para las alertas de inventario.
          </p>
        </header>
        <InventoryAlertList alerts={alerts} />
      </main>
    </Shell>
  );
}
