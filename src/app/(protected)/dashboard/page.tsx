import Link from "next/link";

import { Button } from "@/components/ui/button";
import { verifySession } from "@/lib/dal";
import { formatSolesFromCents } from "@/lib/money";
import { Permission } from "@/lib/rbac/permissions";
import { hasPermission } from "@/lib/rbac/roles";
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
  const chartMax = Math.max(
    1,
    ...(metrics.activity ?? []).flatMap((item) => [Number(item.entry), Number(item.exit)])
  );
  const warehouseMax = Math.max(
    1,
    ...(metrics.stockByWarehouse ?? []).map((item) => item.variants)
  );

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
            <p role="status" className="mt-3 text-sm font-medium">Valoración incompleta</p>
          )}
        </section>
      )}
      {visible.movementActivity && metrics.activity && (
        <section aria-labelledby="activity-heading" className="grid gap-4 border-t pt-5">
          <div>
            <h2 id="activity-heading" className="text-xl font-semibold tracking-tight">Entradas y salidas</h2>
            <p className="text-sm text-muted-foreground">Unidades por día, últimos 7 días (UTC). No incluye transferencias.</p>
          </div>
          <div aria-hidden="true" className="grid h-36 grid-cols-7 items-end gap-2">
            {metrics.activity.map((item) => (
              <div key={item.day} className="flex h-full items-end justify-center gap-1 border-b">
                <div className="w-2 rounded-t bg-primary/50" style={{ height: `${(Number(item.entry) / chartMax) * 100}%` }} />
                <div className="w-2 rounded-t bg-primary" style={{ height: `${(Number(item.exit) / chartMax) * 100}%` }} />
              </div>
            ))}
          </div>
          <table className="w-full text-sm">
            <caption className="sr-only">Tabla de entradas y salidas por día UTC</caption>
            <thead><tr><th scope="col" className="text-left">Día UTC</th><th scope="col" className="text-right">Entradas</th><th scope="col" className="text-right">Salidas</th></tr></thead>
            <tbody>{metrics.activity.map((item) => <tr key={item.day} className="border-t"><th scope="row" className="py-2 text-left font-normal">{item.day}</th><td className="text-right wrap-anywhere tabular-nums">{item.entry}</td><td className="text-right wrap-anywhere tabular-nums">{item.exit}</td></tr>)}</tbody>
          </table>
        </section>
      )}
      {visible.stockByWarehouse && metrics.stockByWarehouse && (
        <section aria-labelledby="warehouse-stock-heading" className="grid gap-4 border-t pt-5">
          <h2 id="warehouse-stock-heading" className="text-xl font-semibold tracking-tight">Variantes con existencias por almacén</h2>
          <div aria-hidden="true" className="grid gap-3">
            {metrics.stockByWarehouse.map((item) => (
              <div key={item.warehouse} className="grid grid-cols-[minmax(0,1fr)_3rem] items-center gap-3">
                <div className="h-3 rounded bg-muted">
                  <div className="h-full rounded bg-primary" style={{ width: `${(item.variants / warehouseMax) * 100}%` }} />
                </div>
                <span className="text-right text-sm tabular-nums">{item.variants}</span>
              </div>
            ))}
          </div>
          <table className="w-full text-sm">
            <caption className="sr-only">Cantidad de variantes con existencia positiva en cada almacén</caption>
            <thead><tr><th scope="col" className="text-left">Almacén</th><th scope="col" className="text-right">Variantes con stock</th></tr></thead>
            <tbody>{metrics.stockByWarehouse.map((item) => <tr key={item.warehouse} className="border-t"><th scope="row" className="py-2 text-left font-normal">{item.warehouse}</th><td className="text-right tabular-nums">{item.variants}</td></tr>)}{metrics.stockByWarehouse.length === 0 && <tr><td colSpan={2} className="py-3 text-muted-foreground">No hay variantes con existencias.</td></tr>}</tbody>
          </table>
        </section>
      )}
      {alertSummary && (
        <section aria-labelledby="alerts-heading" className="grid gap-4 border-t pt-5">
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
