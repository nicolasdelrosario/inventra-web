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
    <Shell className="min-w-0 px-4 pt-8 sm:px-6 sm:pt-10">
      <div className="col-span-1 grid w-full min-w-0 gap-6">
        <header className="border-b pb-7">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Notificaciones
          </h1>
          <p className="text-muted-foreground">
            Estado de lectura personal para las alertas de inventario.
          </p>
        </header>
        <InventoryAlertList alerts={alerts} />
      </div>
    </Shell>
  );
}
