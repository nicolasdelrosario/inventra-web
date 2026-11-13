import Link from "next/link";

import { Shell } from "@/components/shell";
import { verifySession } from "@/lib/dal";
import { Permission } from "@/lib/rbac/permissions";
import { hasPermission } from "@/lib/rbac/roles";
import {
  getReportFilterOptions,
  getReportRows,
  hasAvailableReportReferences,
} from "@/models/reports/queries";
import { parseReportFilters } from "@/models/reports/schemas";

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const labels = {
  stock: "Stock actual",
  movements: "Movimientos",
  warehouse: "Por almacén",
  category: "Por categoría",
  "low-stock": "Stock bajo",
};

export default async function ReportsPage({ searchParams }: Props) {
  const session = await verifySession(Permission.VIEW_REPORTS);
  const params = await searchParams;
  const parsedFilters = parseReportFilters(params);
  if (!parsedFilters.success)
    return (
      <Shell className="min-w-0 px-4 pt-8 sm:px-6 sm:pt-10">
        <div className="mx-auto grid w-full max-w-6xl min-w-0 gap-6">
          <header className="border-b pb-7">
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Reportes de inventario</h1>
          </header>
          <p role="alert">
            Filtros inválidos. Revisa las fechas y los identificadores.
          </p>
        </div>
      </Shell>
    );
  const filters = parsedFilters.data;
  if (!(await hasAvailableReportReferences(session.companyId, filters)))
    return (
      <Shell className="min-w-0 px-4 pt-8 sm:px-6 sm:pt-10">
        <div className="mx-auto grid w-full max-w-6xl min-w-0 gap-6">
          <header className="border-b pb-7">
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Reportes de inventario</h1>
          </header>
          <p role="alert">
            El producto o almacén seleccionado no está disponible.
          </p>
        </div>
      </Shell>
    );
  const options = await getReportFilterOptions(session.companyId);
  const result = await getReportRows(session.companyId, filters);
  const { rows, truncated, limit } = result;
  const records = rows as Record<string, unknown>[];
  const columns = records.length ? Object.keys(records[0]!) : [];
  const exportQuery = new URLSearchParams(
    Object.entries(filters).filter((entry): entry is [string, string] =>
      Boolean(entry[1])
    )
  ).toString();
  return (
    <Shell className="min-w-0 px-4 pt-8 sm:px-6 sm:pt-10">
      <div className="mx-auto grid w-full max-w-6xl min-w-0 gap-6">
        <header className="border-b pb-7">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Reportes de inventario</h1>
        </header>
        <form className="flex min-w-0 flex-wrap items-end gap-3">
          <label className="min-w-0 flex-1">
            Cambiar reporte
            <select
              className="block w-full max-w-full rounded border p-2 sm:w-auto"
              name="report"
              defaultValue={filters.report}
            >
              {Object.entries(labels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          {filters.productId && (
            <input type="hidden" name="productId" value={filters.productId} />
          )}
          <button className="rounded border px-4 py-2">Ver reporte</button>
        </form>
        <p className="text-muted-foreground">
          Al cambiar de reporte se conserva el producto; las fechas y el almacén
          se vuelven a seleccionar según corresponda.
        </p>
        <form className="flex min-w-0 flex-wrap items-end gap-3">
          <input type="hidden" name="report" value={filters.report} />
          {filters.report === "movements" && (
            <>
              <label className="min-w-0 flex-1">
                Desde
                <input
                  className="block w-full max-w-full rounded border p-2 sm:w-auto"
                  type="date"
                  name="from"
                  defaultValue={filters.from}
                />
              </label>
              <label className="min-w-0 flex-1">
                Hasta
                <input
                  className="block w-full max-w-full rounded border p-2 sm:w-auto"
                  type="date"
                  name="to"
                  defaultValue={filters.to}
                />
              </label>
            </>
          )}
          <label className="min-w-0 flex-1">
            Producto
            <select
              className="block w-full max-w-full rounded border p-2 sm:w-auto"
              name="productId"
              defaultValue={filters.productId}
            >
              <option value="">Todos los productos</option>
              {options.products.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.name} ({product.sku})
                </option>
              ))}
            </select>
          </label>
          {filters.report !== "low-stock" && (
            <label className="min-w-0 flex-1">
              Almacén
              <select
                className="block w-full max-w-full rounded border p-2 sm:w-auto"
                name="warehouseId"
                defaultValue={filters.warehouseId}
              >
                <option value="">Todos los almacenes</option>
                {options.warehouses.map((warehouse) => (
                  <option key={warehouse.id} value={warehouse.id}>
                    {warehouse.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <button className="rounded bg-primary px-4 py-2 text-primary-foreground">
            Filtrar
          </button>
        </form>
        {hasPermission(session.role, Permission.EXPORT_REPORTS) && (
          <Link
            className="w-fit rounded border px-4 py-2"
            href={`/dashboard/reportes/export?${exportQuery}`}
          >
            Exportar CSV
          </Link>
        )}
        <p>
          {labels[filters.report]} · {rows.length} filas
          {truncated
            ? ` (mostrando las primeras ${limit}; el resultado está truncado)`
            : ""}
        </p>
        {filters.report === "low-stock" && (
          <p className="text-muted-foreground">
            Existencias agregadas de todos los almacenes por producto; se aplica
            el mínimo global configurado.
          </p>
        )}
        {(filters.report === "stock" ||
          filters.report === "warehouse" ||
          filters.report === "category") && (
          <p className="text-muted-foreground">
            Existencias desglosadas por variante.
          </p>
        )}
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr>
                {columns.map((column) => (
                  <th className="border-b p-2" key={column}>
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {records.map((row, index) => (
                <tr key={index}>
                  {columns.map((column) => (
                    <td className="border-b p-2" key={column}>
                      {String(row[column] ?? "—")}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </Shell>
  );
}
