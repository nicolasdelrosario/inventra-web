import { DEFAULT_LOCALE } from "@/core/constants";
import { formatDate } from "@/lib/format";
import type { getDashboardMetrics } from "@/models/dashboard/queries";

type DashboardMetrics = Awaited<ReturnType<typeof getDashboardMetrics>>;

const quantityFormat = new Intl.NumberFormat(DEFAULT_LOCALE);

function QuantityBar({ value, max }: { value: number | string; max: number }) {
  const amount = Number(value);

  return (
    <div className="grid gap-1 text-right tabular-nums">
      <span className="wrap-anywhere">
        {quantityFormat.format(typeof value === "string" ? BigInt(value) : value)}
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
}: {
  activity: NonNullable<DashboardMetrics["activity"]>;
}) {
  const max = Math.max(1, ...activity.flatMap(({ entry, exit }) => [Number(entry), Number(exit)]));

  return (
    <section aria-labelledby="activity-heading" className="grid gap-4 border-t pt-5">
      <div>
        <h2 id="activity-heading" className="text-xl font-semibold tracking-tight">
          Entradas y salidas
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Unidades de los últimos 7 días en UTC. Excluye transferencias.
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
          {activity.map(({ day, entry, exit }) => (
            <tr key={day} className="border-b last:border-0">
              <th scope="row" className="py-2 text-left font-normal">
                <time dateTime={day}>{formatDate(day, { timeZone: "UTC" })}</time>
              </th>
              <td className="py-2 pl-2"><QuantityBar value={entry} max={max} /></td>
              <td className="py-2 pl-2"><QuantityBar value={exit} max={max} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

export function WarehouseStock({
  warehouses,
}: {
  warehouses: NonNullable<DashboardMetrics["stockByWarehouse"]>;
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
            {warehouses.map(({ warehouse, variants }) => (
              <tr key={warehouse} className="border-b last:border-0">
                <th scope="row" className="py-2 text-left font-normal wrap-anywhere">{warehouse}</th>
                <td className="py-2 pl-2"><QuantityBar value={variants} max={max} /></td>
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
