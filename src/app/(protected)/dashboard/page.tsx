import Link from "next/link";

import { Button } from "@/components/ui/button";
import { DEFAULT_LOCALE } from "@/core/constants";
import { Routes } from "@/core/routes";
import { verifySession } from "@/lib/dal";
import { formatSolesFromCents } from "@/lib/money";
import { Permission } from "@/lib/rbac/permissions";
import { hasPermission } from "@/lib/rbac/roles";
import { MovementActivity, WarehouseStock } from "@/models/dashboard/components/inventory-comparisons";
import { getDashboardMetrics } from "@/models/dashboard/queries";
import { InventoryAlertList } from "@/models/inventory-alerts/components/inventory-alert-list";
import { InventoryAlertsService } from "@/models/inventory-alerts/mvc/service";

const quantityFormat = new Intl.NumberFormat(DEFAULT_LOCALE);

export default async function Page() {
  const session = await verifySession();
  const canViewReports = hasPermission(session.role, Permission.VIEW_REPORTS);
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
    valuation: canViewReports,
  };
  const [metrics, alertSummary] = await Promise.all([
    getDashboardMetrics(session.companyId, visible),
    visible.alerts
      ? InventoryAlertsService.getDashboardSummary(session.companyId, session.userId)
      : undefined,
  ]);
  const lowStockHref = canViewReports
    ? `${Routes.reports.path}?report=low-stock#report-result`
    : visible.alerts
      ? `${Routes.alerts.path}?tipo=stock_low`
      : undefined;
  const cards = [
    { label: "Productos (total)", value: metrics.products, href: Routes.products.path },
    { label: "Almacenes (total)", value: metrics.warehouses, href: Routes.warehouses.path },
    { label: "Alertas activas", value: alertSummary?.total, href: Routes.alerts.path },
    { label: "Productos con stock bajo", value: metrics.lowStock, href: lowStockHref },
  ];
  return (
    <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-8 sm:px-6 sm:py-10">
      <header className="border-b pb-7">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Resumen</h1>
      </header>
      <section
        aria-label="Métricas de inventario"
        className="grid grid-cols-2 gap-x-5 gap-y-7 lg:grid-cols-4"
      >
        {cards.map(({ label, value, href }) => value !== undefined && (
          <article key={label} className="relative flex min-w-0 flex-col justify-between gap-3 border-t pt-4">
            <h2 className="text-sm text-muted-foreground">
              {href ? (
                <Link
                  href={href}
                  prefetch={false}
                  className="text-action-text underline underline-offset-4 after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:rounded-sm focus-visible:after:outline-2 focus-visible:after:outline-offset-4 focus-visible:after:outline-ring"
                >
                  {label}
                </Link>
              ) : label}
            </h2>
            <p className="text-3xl font-semibold tracking-tight wrap-anywhere tabular-nums">
              {quantityFormat.format(value)}
            </p>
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
                {metrics.valuationIssues?.invalidPositions && (
                  <p className="mt-1 text-muted-foreground">
                    Hay posiciones con referencias de producto, variante o almacén que requieren revisión.
                  </p>
                )}
                {metrics.valuationIssues?.costOrHistory && (
                  <p className="mt-1 text-muted-foreground">
                    Hay existencias con costo desconocido o con diferencias en el saldo de Kardex.
                  </p>
                )}
              </div>
              {hasPermission(session.role, Permission.READ_KARDEX) && (
                <div className="flex flex-wrap gap-2">
                  {metrics.valuationIssues?.invalidPositions && (
                    <Button asChild variant="outline" size="sm">
                      <Link href={`${Routes.kardexValuation.path}?motivo=referencias`} prefetch={false}>
                        Revisar referencias
                      </Link>
                    </Button>
                  )}
                  {metrics.valuationIssues?.costOrHistory && (
                    <Button asChild variant="outline" size="sm">
                      <Link href={`${Routes.kardexValuation.path}?motivo=costos-y-saldos`} prefetch={false}>
                        Revisar costos y saldos
                      </Link>
                    </Button>
                  )}
                </div>
              )}
            </div>
          )}
        </section>
      )}
      {metrics.activity && <MovementActivity activity={metrics.activity} canViewReports={canViewReports} />}
      {metrics.stockByWarehouse && <WarehouseStock warehouses={metrics.stockByWarehouse} canViewReports={canViewReports} />}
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
              <Link href={Routes.alerts.path} prefetch={false}>Ver todas las alertas</Link>
            </Button>
          </div>
          <InventoryAlertList alerts={alertSummary.alerts} />
        </section>
      )}
    </div>
  );
}
