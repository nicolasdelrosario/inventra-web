import Link from "next/link";

import { Button } from "@/components/ui/button";
import { verifySession } from "@/lib/dal";
import { Permission } from "@/lib/rbac/permissions";
import { hasPermission } from "@/lib/rbac/roles";
import { getVisibleAlertCount } from "@/models/dashboard/alert-count";
import { getDashboardMetrics } from "@/models/dashboard/queries";
import { InventoryAlertList } from "@/models/inventory-alerts/components/inventory-alert-list";
import { InventoryAlertsService } from "@/models/inventory-alerts/mvc/service";

export default async function Page() {
  const session = await verifySession();
  const visible = {
    products: hasPermission(session.role, Permission.READ_PRODUCT),
    warehouses: hasPermission(session.role, Permission.READ_WAREHOUSE),
    alerts: hasPermission(session.role, Permission.READ_ALERT),
    lowStock:
      hasPermission(session.role, Permission.READ_PRODUCT) &&
      hasPermission(session.role, Permission.READ_STOCK),
  };
  const alerts = visible.alerts
    ? await InventoryAlertsService.list(session.companyId, session.userId)
    : [];
  const metrics = await getDashboardMetrics(session.companyId, visible);
  const cards = [
    ["Productos (total)", metrics.products],
    ["Almacenes (total)", metrics.warehouses],
    ["Alertas activas", getVisibleAlertCount(alerts, visible.alerts)],
    ["Productos con stock bajo", metrics.lowStock],
  ].filter((card): card is [string, number] => card[1] !== undefined);

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-8 sm:px-6 sm:py-10">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b pb-7">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Resumen</h1>
          <p className="mt-2 text-muted-foreground">
            Resumen del inventario de tu empresa.
          </p>
        </div>
        <Button asChild variant="outline">
          <Link href="/dashboard/alertas">Ver todas las alertas</Link>
        </Button>
      </header>
      <section
        aria-label="Métricas de inventario"
        className="grid grid-cols-2 gap-x-5 gap-y-7 lg:grid-cols-4"
      >
        {cards.map(([label, value]) => (
          <article key={label} className="border-t pt-4">
            <h2 className="text-sm text-muted-foreground">{label}</h2>
            <p className="mt-3 text-3xl font-semibold tabular-nums tracking-tight">{value}</p>
          </article>
        ))}
      </section>
      <section aria-label="Alertas de inventario" className="grid gap-4">
        <h2 className="text-xl font-semibold tracking-tight">Alertas de inventario</h2>
        <InventoryAlertList alerts={alerts.slice(0, 5)} />
      </section>
    </div>
  );
}
