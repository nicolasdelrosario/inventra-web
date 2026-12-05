import Link from "next/link";

import { Shell } from "@/components/shell";
import { Button } from "@/components/ui/button";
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
import { formatDate } from "@/lib/format";
import { parseAsTablePage } from "@/lib/parsers";
import { Permission } from "@/lib/rbac/permissions";
import { hasPermission } from "@/lib/rbac/roles";
import { idParamsSchema } from "@/lib/schemas";
import { cn } from "@/lib/utils";
import { reportColumnLabels, reportColumns, reportLabels } from "@/models/reports/columns";
import { ReportExportLink } from "@/models/reports/components/report-export-link";
import { ReportFiltersForm } from "@/models/reports/components/report-filters-form";
import { getReportPage } from "@/models/reports/queries";
import { readReportFilterParams, reportFiltersSchema, reportTypeSchema } from "@/models/reports/schemas";

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const numericColumns = new Set(["quantity", "minStock", "reservedQuantity", "available"]);
const reportLinkClass = "inline-block max-w-52 whitespace-normal text-action-text underline underline-offset-4 wrap-anywhere";
const quantities = new Intl.NumberFormat(DEFAULT_LOCALE);

function renderReportCell(
  column: keyof typeof reportColumnLabels,
  row: Record<string, unknown>,
  canRead: { stock: boolean; movement: boolean; kardex: boolean }
) {
  const value = row[column];
  if (column === "product" && canRead.stock && typeof value === "string") {
    const stockId = typeof row.stockId === "string" ? row.stockId : undefined;
    const productId = typeof row.productId === "string" ? row.productId : undefined;
    if (stockId || productId) {
      return (
        <Link
          href={{ pathname: Routes.stock.path, query: stockId ? { stockId } : { stockProductId: productId } }}
          aria-label={stockId ? `Ver stock de ${value}, ${row.variant}, ${row.variantSku}, ${row.warehouse}` : `Ver stock de ${value}`}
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
        className={`${reportLinkClass} min-w-28`}
        prefetch={false}
      >
        {reference || "Ver movimiento"}
      </Link>
    );
  }
  if (column === "variant" && typeof row.variantSku === "string") {
    return (
      <div className="grid min-w-28 max-w-48 gap-0.5 whitespace-normal wrap-anywhere">
        <span>{String(value ?? "—")}</span>
        <span className="font-mono text-xs text-muted-foreground">
          <span className="sr-only">SKU de variante </span>
          {row.variantSku}
        </span>
      </div>
    );
  }
  if (column === "warehouse" && typeof row.lotNumber === "string" && row.lotNumber.trim()) {
    const label = `Lote ${row.lotNumber}`;
    return (
      <div className="grid min-w-40 max-w-52 gap-0.5 whitespace-normal wrap-anywhere">
        <span>{String(value ?? "—")}</span>
        {canRead.kardex && typeof row.lotId === "string" && typeof row.movementId === "string" ? (
          <Link
            href={{ pathname: Routes.kardex.path, query: { movementId: row.movementId, lotId: row.lotId } }}
            aria-label={`${label} en ${value}, ver Kardex`}
            className={`${reportLinkClass} w-fit font-mono text-xs`}
            prefetch={false}
          >
            {label}
          </Link>
        ) : (
          <span className="font-mono text-xs text-muted-foreground">{label}</span>
        )}
      </div>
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
    kardex: hasPermission(session.role, Permission.READ_KARDEX),
  };
  const search = await searchParams;
  const page = parseAsTablePage.parseServerSide(search.page);
  const input = readReportFilterParams(search);
  const parsed = reportFiltersSchema.safeParse(input);
  const filters = parsed.success ? parsed.data : null;
  const issue = parsed.success ? undefined : parsed.error.issues[0];
  const report = filters?.report ?? reportTypeSchema.safeParse(input.report).data ?? "stock";
  const selectedId = idParamsSchema.safeParse({ id: input.productId }).data?.id;
  const { options, warehouse, unavailableField, result } = await getReportPage(session.companyId, filters, page, {
    productId: selectedId,
    warehouseId: input.warehouseId,
  });
  const warehouseId = warehouse?.id;

  const error = issue?.code === "custom" ? issue.message
    : issue ? "Revisa el tipo de reporte, las fechas o las opciones seleccionadas."
    : unavailableField ? "El producto o almacén seleccionado no está disponible."
    : null;
  const issueField = issue?.path[0];
  const invalidField = typeof issueField === "string" ? issueField : unavailableField;
  const movementType = reportFiltersSchema.shape.movementType.safeParse(input.movementType).data;
  const positiveStock = reportFiltersSchema.shape.positiveStock.safeParse(input.positiveStock).data;
  const appliedFilters: { label: string; value: string }[] = [];
  if (options.product) {
    appliedFilters.push({ label: "Producto", value: `${options.product.name} · ${options.product.sku}` });
  }
  if (filters?.positiveStock) {
    appliedFilters.push({
      label: "Saldo",
      value: warehouse ? `Existencias físicas en ${warehouse.name}` : "Posiciones con existencias físicas",
    });
  } else if (warehouse) {
    appliedFilters.push({ label: "Almacén", value: warehouse.name });
  }
  if (filters?.movementType) {
    appliedFilters.push({ label: "Tipo de movimiento", value: MOVEMENT_TYPE_LABEL[filters.movementType] });
  }
  if (filters?.from) {
    appliedFilters.push({ label: "Desde (UTC)", value: formatDate(filters.from, { timeZone: "UTC" }) });
  }
  if (filters?.to) {
    appliedFilters.push({ label: "Hasta (UTC)", value: formatDate(filters.to, { timeZone: "UTC" }) });
  }
  const columns = reportColumns[report].filter(
    (column) => column !== "productId" && column !== "variantSku" && column !== "lotNumber"
  );
  const isLowStock = report === "low-stock";
  const showsPhysicalQuantity = report === "stock" || isLowStock;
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
        <ReportFiltersForm
          key={JSON.stringify({ input, page })}
          initialReport={report}
          from={input.from}
          to={input.to}
          product={options.product}
          warehouseId={warehouseId}
          warehouses={options.warehouses}
          movementType={movementType}
          positiveStock={positiveStock}
          error={error ? { message: error, field: invalidField } : undefined}
        />

        {result && (
          <section aria-labelledby="report-result" className="grid min-w-0 gap-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <h2
                  id="report-result"
                  tabIndex={-1}
                  className="scroll-mt-20 rounded-sm text-xl font-semibold tracking-tight focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
                >
                  {reportLabels[report]}
                </h2>
                {appliedFilters.length > 0 ? (
                  <dl aria-label="Filtros aplicados" className="mt-2 flex flex-wrap gap-x-5 gap-y-2 text-sm">
                    {appliedFilters.map(({ label, value }) => (
                      <div key={label} className="min-w-0 max-w-full wrap-anywhere">
                        <dt className="text-xs text-muted-foreground">{label}</dt>
                        <dd>{value}</dd>
                      </div>
                    ))}
                  </dl>
                ) : (
                  <p className="mt-1 text-sm text-muted-foreground">Sin filtros aplicados</p>
                )}
                {result.rows.length > 0 && (
                  <p className="mt-1 text-sm text-muted-foreground">
                    {result.rows.length === 1
                      ? `Fila ${quantities.format(result.offset + 1)}`
                      : `Filas ${quantities.format(result.offset + 1)}–${quantities.format(result.offset + result.rows.length)}`}
                  </p>
                )}
              </div>
              {hasPermission(session.role, Permission.EXPORT_REPORTS) && (
                <ReportExportLink key={downloadQuery.toString()} href={`${Routes.reports.path}/export?${downloadQuery}`} />
              )}
            </div>
            {report === "stock" && (
              <p className="text-sm text-muted-foreground">
                El saldo transferible está limitado por las unidades sin reservar y por los lotes vigentes.
              </p>
            )}
            {isLowStock && (
              <p className="text-sm text-muted-foreground">
                Existencias físicas de cada producto frente a su mínimo global. Incluye las unidades reservadas y las de lotes vencidos.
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
              <div className="min-w-0 overflow-hidden rounded-lg border outline-offset-2 outline-ring has-[>[data-slot=table-container]:focus-visible]:outline-2">
                <Table
                  aria-labelledby="report-result"
                  scrollLabel="Tabla del reporte"
                  className={isLowStock ? "max-sm:table-fixed" : undefined}
                >
                  <TableHeader>
                    <TableRow>
                      {columns.map((column) => (
                        <TableHead scope="col" key={column}
                          className={cn(
                            numericColumns.has(column) && "text-right",
                            isLowStock && numericColumns.has(column) && "max-sm:w-[30%] max-sm:whitespace-normal",
                            isLowStock && column === "sku" && "hidden sm:table-cell"
                          )}
                        >
                          {showsPhysicalQuantity && column === "quantity" ? "Cantidad física"
                            : report === "movements" && column === "warehouse" ? "Almacén y lote"
                            : reportColumnLabels[column]}
                        </TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {result.rows.map((row, index) => (
                      <TableRow key={index}>
                        {columns.map((column) => (
                          <TableCell key={column}
                            className={cn(
                              numericColumns.has(column) && "text-right tabular-nums",
                              isLowStock && "max-sm:whitespace-normal max-sm:wrap-anywhere",
                              isLowStock && numericColumns.has(column) && "max-sm:text-xs",
                              isLowStock && column === "sku" && "hidden sm:table-cell"
                            )}
                          >
                            {renderReportCell(column, row, canRead)}
                            {isLowStock && column === "product" && typeof row.sku === "string" && (
                              <span className="mt-0.5 block font-mono text-xs text-muted-foreground wrap-anywhere sm:hidden">
                                <span className="sr-only">SKU de producto </span>
                                {row.sku}
                              </span>
                            )}
                          </TableCell>
                        ))}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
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
