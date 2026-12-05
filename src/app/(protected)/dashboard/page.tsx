import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Routes } from "@/core/routes";
import { verifySession } from "@/lib/dal";
import { formatSolesFromCents } from "@/lib/money";
import { Permission } from "@/lib/rbac/permissions";
import { hasPermission } from "@/lib/rbac/roles";
import { MovementActivity, WarehouseStock } from "@/models/dashboard/components/inventory-comparisons";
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
    movementActivity: hasPermission(session.role, Permission.READ_MOVEMENT),
    stockByWarehouse:
      hasPermission(session.role, Permission.READ_STOCK) &&
      hasPermission(session.role, Permission.READ_WAREHOUSE),
    valuation: hasPermission(session.role, Permission.VIEW_REPORTS),
  };
  const [metrics, alertSummary] = await Promise.all([
    getDashboardMetrics(session.companyId, visible),
    visible.alerts
      ? InventoryAlertsService.getDashboardSummary(session.companyId, session.userId)
      : undefined,
  ]);
  const cards = [
    ["Productos (total)", metrics.products],
    ["Almacenes (total)", metrics.warehouses],
    ["Alertas activas", alertSummary?.total],
    ["Productos con stock bajo", metrics.lowStock],
  ].filter((card): card is [string, number] => card[1] !== undefined);
  return (
    <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-8 sm:px-6 sm:py-10">
      <header className="border-b pb-7">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Resumen</h1>
        <p className="mt-2 text-muted-foreground">
          Resumen del inventario de tu empresa.
        </p>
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
      {visible.valuation && (
        <section aria-label="Valoración interna" className="border-t pt-5">
          <h2 className="text-xl font-semibold tracking-tight">Valoración interna</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Estimación de control interno; no es una valoración contable ni tributaria.
          </p>
          {metrics.valuationCents !== undefined ? (
            <p className="mt-3 text-lg font-semibold wrap-anywhere tabular-nums min-[360px]:text-xl sm:text-2xl">
              {formatSolesFromCents(metrics.valuationCents)}
            </p>
          ) : (
            <div className="mt-3 grid justify-items-start gap-3">
              <div role="status" className="text-sm">
                <p className="font-medium">Valoración incompleta</p>
                <p className="mt-1 text-muted-foreground">
                  Hay existencias con costo desconocido o con diferencias en el saldo de Kardex.
                </p>
              </div>
              {hasPermission(session.role, Permission.READ_KARDEX) && (
                <Button asChild variant="outline" size="sm">
                  <Link href={Routes.kardexValuation.path} prefetch={false}>Revisar valoración</Link>
                </Button>
              )}
            </div>
          )}
        </section>
      )}
      {metrics.activity && <MovementActivity activity={metrics.activity} />}
      {metrics.stockByWarehouse && <WarehouseStock warehouses={metrics.stockByWarehouse} />}
      {alertSummary && (
        <section
          data-alert-feed=""
          tabIndex={-1}
          aria-labelledby="alerts-heading"
          className="grid gap-4 border-t pt-5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="alerts-heading" className="text-xl font-semibold tracking-tight">
              Alertas recientes
            </h2>
            <Button asChild variant="outline">
              <Link href="/dashboard/alertas">Ver todas las alertas</Link>
            </Button>
          </div>
          <InventoryAlertList alerts={alertSummary.alerts} />
        </section>
      )}
    </div>
  );
}
