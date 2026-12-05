import Link from "next/link";

import { DEFAULT_LOCALE, MovementType } from "@/core/constants";
import { Routes } from "@/core/routes";
import { formatDate } from "@/lib/format";
import type { getDashboardMetrics } from "@/models/dashboard/queries";

type DashboardMetrics = Awaited<ReturnType<typeof getDashboardMetrics>>;

const quantityFormat = new Intl.NumberFormat(DEFAULT_LOCALE);
const quantityLinkClass = "block rounded-sm text-action-text underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

function formatQuantity(value: number | string) {
  return quantityFormat.format(typeof value === "string" ? BigInt(value) : value);
}

function QuantityBar({ value, max }: { value: number | string; max: number }) {
  const amount = Number(value);

  return (
    <div className="grid gap-1 text-right tabular-nums">
      <span className="wrap-anywhere">
        {formatQuantity(value)}
      </span>
      <div aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-primary"
          style={{ width: `${(amount / max) * 100}%`, minWidth: amount > 0 ? 2 : undefined }}
        />
      </div>
    </div>
  );
}

export function MovementActivity({
  activity,
  canViewReports = false,
}: {
  activity: NonNullable<DashboardMetrics["activity"]>;
  canViewReports?: boolean;
}) {
  const max = Math.max(1, ...activity.flatMap(({ entry, exit }) => [Number(entry), Number(exit)]));

  return (
    <section aria-labelledby="activity-heading" className="grid gap-4 border-t pt-5">
      <div>
        <h2 id="activity-heading" className="text-xl font-semibold tracking-tight">
          Entradas y salidas
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Unidades registradas en los últimos 7 días en UTC. Excluye transferencias.
        </p>
      </div>
      <table className="w-full table-fixed text-sm">
        <caption className="sr-only">Unidades de entrada y salida por día UTC</caption>
        <thead>
          <tr className="border-b">
            <th scope="col" className="w-24 pb-2 text-left font-medium sm:w-28">Día UTC</th>
            <th scope="col" className="pb-2 pl-2 text-right font-medium">Entradas</th>
            <th scope="col" className="pb-2 pl-2 text-right font-medium">Salidas</th>
          </tr>
        </thead>
        <tbody>
          {activity.map(({ day, entry, exit }) => {
            const dateLabel = formatDate(day, { timeZone: "UTC" });
            return (
              <tr key={day} className="border-b last:border-0">
                <th scope="row" className="py-2 text-left font-normal">
                  <time dateTime={day}>{dateLabel}</time>
                </th>
                {([
                  { type: MovementType.ENTRY, label: "entrada", quantity: entry },
                  { type: MovementType.EXIT, label: "salida", quantity: exit },
                ]).map(({ type, label, quantity }) => (
                  <td key={type} className="py-2 pl-2">
                    {canViewReports && Number(quantity) > 0 ? (
                      <Link
                        href={{
                          pathname: Routes.reports.path,
                          query: { report: "movements", from: day, to: day, movementType: type },
                          hash: "report-result",
                        }}
                        aria-label={`Ver ${formatQuantity(quantity)} unidades de ${label} del ${dateLabel}`}
                        className={quantityLinkClass}
                        prefetch={false}
                      >
                        <QuantityBar value={quantity} max={max} />
                      </Link>
                    ) : <QuantityBar value={quantity} max={max} />}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}

export function WarehouseStock({
  warehouses,
  canViewReports = false,
}: {
  warehouses: NonNullable<DashboardMetrics["stockByWarehouse"]>;
  canViewReports?: boolean;
}) {
  const max = warehouses.reduce((highest, row) => Math.max(highest, row.variants), 1);

  return (
    <section aria-labelledby="warehouse-stock-heading" className="grid gap-4 border-t pt-5">
      <h2 id="warehouse-stock-heading" className="text-xl font-semibold tracking-tight">
        Variantes con existencias por almacén
      </h2>
      {warehouses.length > 0 ? (
        <table className="w-full table-fixed text-sm">
          <caption className="sr-only">Variantes con existencias en cada almacén</caption>
          <thead>
            <tr className="border-b">
              <th scope="col" className="w-3/5 pb-2 text-left font-medium">Almacén</th>
              <th scope="col" className="pb-2 pl-2 text-right font-medium">Variantes con stock</th>
            </tr>
          </thead>
          <tbody>
            {warehouses.map(({ warehouseId, warehouse, variants }) => (
              <tr key={warehouseId} className="border-b last:border-0">
                <th scope="row" className="py-2 text-left font-normal wrap-anywhere">{warehouse}</th>
                <td className="py-2 pl-2">
                  {canViewReports ? (
                    <Link
                      href={{
                        pathname: Routes.reports.path,
                        query: { report: "warehouse", warehouseId, positiveStock: "true" },
                        hash: "report-result",
                      }}
                      aria-label={`Ver ${formatQuantity(variants)} ${variants === 1 ? "variante" : "variantes"} con existencias en ${warehouse}`}
                      className={quantityLinkClass}
                      prefetch={false}
                    >
                      <QuantityBar value={variants} max={max} />
                    </Link>
                  ) : <QuantityBar value={variants} max={max} />}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="text-sm text-muted-foreground">No hay variantes con existencias.</p>
      )}
    </section>
  );
}
