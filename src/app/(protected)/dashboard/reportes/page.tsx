import Link from "next/link";

import { Shell } from "@/components/shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  DEFAULT_LOCALE,
  MOVEMENT_REASON_LABEL,
  MOVEMENT_TYPE_LABEL,
  type MovementReason,
  type MovementType,
} from "@/core/constants";
import { Routes } from "@/core/routes";
import { verifySession } from "@/lib/dal";
import { EXPORT_ROW_LIMIT } from "@/lib/export";
import { formatDate } from "@/lib/format";
import { parseAsTablePage } from "@/lib/parsers";
import { Permission } from "@/lib/rbac/permissions";
import { hasPermission } from "@/lib/rbac/roles";
import { idParamsSchema } from "@/lib/schemas";
import { reportColumnLabels, reportColumns } from "@/models/reports/columns";
import { ReportProductFilter } from "@/models/reports/components/report-product-filter";
import { getReportFilterOptions, getReportPage } from "@/models/reports/queries";
import { readReportFilterParams, reportFiltersSchema, reportTypeSchema } from "@/models/reports/schemas";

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

const selectClass = "h-8 w-full min-w-0 rounded-lg border border-input bg-background px-2.5 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm";
const numericColumns = new Set(["quantity", "minStock", "reservedQuantity", "available"]);
const reportLinkClass = "inline-block max-w-52 whitespace-normal text-primary underline underline-offset-4 wrap-anywhere";
const quantities = new Intl.NumberFormat(DEFAULT_LOCALE);

function renderReportCell(
  column: keyof typeof reportColumnLabels,
  row: Record<string, unknown>,
  canRead: { stock: boolean; movement: boolean }
) {
  const value = row[column];
  if (column === "product" && canRead.stock && typeof value === "string") {
    const stockId = typeof row.stockId === "string" ? row.stockId : undefined;
    const productId = typeof row.productId === "string" ? row.productId : undefined;
    if (stockId || productId) {
      return (
        <Link
          href={{ pathname: Routes.stock.path, query: stockId ? { stockId } : { stockProductId: productId } }}
          aria-label={stockId ? `Ver stock de ${value}, ${row.variant}, ${row.warehouse}` : `Ver stock de ${value}`}
          className={reportLinkClass}
          prefetch={false}
        >
          {value}
        </Link>
      );
    }
  }
  if (column === "reference" && canRead.movement && typeof row.movementId === "string") {
    const reference = typeof value === "string" ? value.trim() : "";
    return (
      <Link
        href={`${Routes.movements.path}/${row.movementId}`}
        aria-label={reference ? `Ver movimiento ${reference}` : undefined}
        className={reportLinkClass}
        prefetch={false}
      >
        {reference || "Ver movimiento"}
      </Link>
    );
  }
  if (column === "date" && value instanceof Date)
    return formatDate(value, { timeZone: "UTC", hour: "2-digit", minute: "2-digit" });
  if (column === "type" && typeof value === "string")
    return MOVEMENT_TYPE_LABEL[value as MovementType] ?? value;
  if (column === "reason" && typeof value === "string")
    return MOVEMENT_REASON_LABEL[value as MovementReason] ?? value;
  return String(value ?? "—");
}

export default async function ReportsPage({ searchParams }: Props) {
  const session = await verifySession(Permission.VIEW_REPORTS);
  const canRead = {
    stock: hasPermission(session.role, Permission.READ_STOCK),
    movement: hasPermission(session.role, Permission.READ_MOVEMENT),
  };
  const search = await searchParams;
  const page = parseAsTablePage.parseServerSide(search.page);
  const input = readReportFilterParams(search);
  const parsed = reportFiltersSchema.safeParse(input);
  const filters = parsed.success ? parsed.data : null;
  const issue = parsed.success ? undefined : parsed.error.issues[0];
  const report = filters?.report ?? reportTypeSchema.safeParse(input.report).data ?? "stock";
  const selectedId = idParamsSchema.safeParse({ id: input.productId }).data?.id;
  const options = await getReportFilterOptions(session.companyId, selectedId);
  const productId = options.product?.id;
  const warehouseId = options.warehouses.find(({ id }) => id === input.warehouseId?.toLowerCase())?.id;
  const unavailableReference = (filters?.productId && !productId) || (filters?.warehouseId && !warehouseId);

  const error = issue?.code === "custom" ? issue.message
    : issue ? "Revisa el tipo de reporte, las fechas o las opciones seleccionadas."
    : unavailableReference ? "El producto o almacén seleccionado no está disponible."
    : null;
  const result = filters && !error ? await getReportPage(session.companyId, filters, page) : null;
  const columns = reportColumns[report].filter((column) => column !== "productId");
  const exportQuery = new URLSearchParams(
    Object.entries(filters ?? {}).filter((entry): entry is [string, string] =>
      Boolean(entry[1])
    )
  ).toString();
  const downloadQuery = new URLSearchParams(exportQuery);
  downloadQuery.set("workspaceCompanyId", session.companyId);
  const pageHref = (target: number) => {
    const query = new URLSearchParams(exportQuery);
    if (target > 1) query.set("page", String(target));
    return `${Routes.reports.path}?${query}#report-result`;
  };

  return (
    <Shell className="min-w-0 px-4 pt-8 sm:px-6 sm:pt-10">
      <div className="mx-auto grid w-full max-w-6xl min-w-0 gap-6">
        <header className="border-b pb-7">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Reportes de inventario</h1>
        </header>
        <div key={JSON.stringify({ input, page })} className="grid min-w-0 gap-5 border-b pb-6">
          <form className="flex min-w-0 flex-wrap items-end gap-3">
            <label className="grid min-w-0 flex-1 gap-1.5 text-sm font-medium sm:max-w-64">
              Tipo de reporte
              <select className={selectClass} name="report" defaultValue={report}>
                {Object.entries(labels).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </label>
            {productId && <input type="hidden" name="productId" value={productId} />}
            <Button type="submit" size="sm" variant="outline">Ver reporte</Button>
          </form>

          <form className="grid min-w-0 gap-3" aria-label="Filtros del reporte">
            <input type="hidden" name="report" value={report} />
            <div className="grid min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {report === "movements" && (
                <>
                  <label className="grid min-w-0 gap-1.5 text-sm font-medium">
                    Desde (UTC)
                    <Input type="date" name="from" defaultValue={input.from}
                      aria-invalid={issue?.path[0] === "from" || undefined}
                      aria-describedby={issue?.path[0] === "from" ? "report-error" : undefined}
                    />
                  </label>
                  <label className="grid min-w-0 gap-1.5 text-sm font-medium">
                    Hasta (UTC)
                    <Input type="date" name="to" defaultValue={input.to}
                      aria-invalid={issue?.path[0] === "to" || undefined}
                      aria-describedby={issue?.path[0] === "to" ? "report-error" : undefined}
                    />
                  </label>
                </>
              )}
              <ReportProductFilter
                selected={options.product}
                errorId={issue?.path[0] === "productId" || (filters?.productId && !productId) ? "report-error" : undefined}
              />
              {report !== "low-stock" && (
                <label className="grid min-w-0 gap-1.5 text-sm font-medium">
                  Almacén
                  <select className={selectClass} name="warehouseId" defaultValue={warehouseId ?? ""}>
                    <option value="">Todos los almacenes</option>
                    {options.warehouses.map((warehouse) => (
                      <option key={warehouse.id} value={warehouse.id}>{warehouse.name}</option>
                    ))}
                  </select>
                </label>
              )}
            </div>
            {error && <p id="report-error" role="alert" className="text-sm text-destructive">{error}</p>}
            <div className="flex flex-wrap gap-2">
              <Button type="submit" size="sm">Aplicar filtros</Button>
              {(error || filters?.from || filters?.to || productId || warehouseId) && (
                <Button asChild size="sm" variant="ghost">
                  <Link href={Routes.reports.path + "?report=" + report}>Limpiar filtros</Link>
                </Button>
              )}
            </div>
          </form>
        </div>

        {result && (
          <section aria-labelledby="report-result" className="grid min-w-0 gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 id="report-result" className="scroll-mt-20 text-xl font-semibold tracking-tight">{labels[report]}</h2>
                {result.rows.length > 0 && (
                  <p className="mt-1 text-sm text-muted-foreground">
                    {result.rows.length === 1
                      ? `Fila ${quantities.format(result.offset + 1)}`
                      : `Filas ${quantities.format(result.offset + 1)}–${quantities.format(result.offset + result.rows.length)}`}
                  </p>
                )}
              </div>
              {hasPermission(session.role, Permission.EXPORT_REPORTS) && (
                <div className="grid min-w-0 justify-items-start gap-1 sm:justify-items-end">
                  <Button asChild size="sm" variant="outline">
                    <a href={`${Routes.reports.path}/export?${downloadQuery}`} aria-describedby="report-export-scope" download>
                      Exportar CSV
                    </a>
                  </Button>
                  <p id="report-export-scope" className="text-xs text-muted-foreground">
                    Desde la primera fila, hasta {quantities.format(EXPORT_ROW_LIMIT)} resultados filtrados.
                  </p>
                </div>
              )}
            </div>
            {report === "stock" && (
              <p className="text-sm text-muted-foreground">
                El saldo transferible está limitado por las unidades sin reservar y por los lotes vigentes.
              </p>
            )}
            {report === "low-stock" && (
              <p className="text-sm text-muted-foreground">
                Existencias agregadas de todos los almacenes por producto con su mínimo global configurado.
              </p>
            )}
            {result.rows.length === 0 ? (
              <div className="grid justify-items-center gap-3 rounded-lg border p-6 text-center text-sm text-muted-foreground">
                <p role="status">{page > 1 ? "No hay resultados en esta página." : "No hay resultados con estos filtros."}</p>
                {page > 1 && (
                  <Button asChild size="sm" variant="outline">
                    <Link href={pageHref(1)}>Volver a la primera página</Link>
                  </Button>
                )}
              </div>
            ) : (
              <>
                <p id="report-scroll-help" className="text-xs text-muted-foreground sm:sr-only">
                  Desplázate horizontalmente para ver todas las columnas.
                </p>
                <div
                  role="region"
                  aria-label="Tabla del reporte"
                  aria-describedby="report-scroll-help"
                  tabIndex={0}
                  className="min-w-0 overflow-x-auto rounded-lg border focus-visible:ring-2 focus-visible:ring-ring [&>[data-slot=table-container]]:overflow-visible"
                >
                  <Table aria-labelledby="report-result">
                    <TableHeader>
                      <TableRow>
                        {columns.map((column) => (
                          <TableHead scope="col" key={column}
                            className={numericColumns.has(column) ? "text-right" : undefined}
                          >
                            {report === "stock" && column === "quantity" ? "Cantidad física" : reportColumnLabels[column]}
                          </TableHead>
                        ))}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {result.rows.map((row, index) => (
                        <TableRow key={index}>
                          {columns.map((column) => (
                            <TableCell key={column}
                              className={numericColumns.has(column) ? "text-right tabular-nums" : undefined}
                            >
                              {renderReportCell(column, row, canRead)}
                            </TableCell>
                          ))}
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </>
            )}
            {result.rows.length > 0 && (page > 1 || result.hasNext) && (
              <nav aria-label="Paginación del reporte" className="flex flex-wrap items-center gap-2">
                {page > 1 && (
                  <Button asChild size="sm" variant="outline">
                    <Link href={pageHref(page - 1)} prefetch={false}>Anterior</Link>
                  </Button>
                )}
                <span aria-current="page" className="px-1 text-sm text-muted-foreground">Página {page}</span>
                {result.hasNext && (
                  <Button asChild size="sm" variant="outline">
                    <Link href={pageHref(page + 1)} prefetch={false}>Siguiente</Link>
                  </Button>
                )}
              </nav>
            )}
          </section>
        )}
      </div>
    </Shell>
  );
}
