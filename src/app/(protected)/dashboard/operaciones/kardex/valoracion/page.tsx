import Link from "next/link";

import { Shell } from "@/components/shell";
import { Button } from "@/components/ui/button";
import { DEFAULT_LOCALE } from "@/core/constants";
import { Routes } from "@/core/routes";
import { verifySession } from "@/lib/dal";
import { parseAsTablePage } from "@/lib/parsers";
import { Permission } from "@/lib/rbac/permissions";
import { hasPermission } from "@/lib/rbac/roles";
import { KardexService } from "@/models/kardex/mvc/service";
import type { ValuationIssue } from "@/models/kardex/valuation-positions";
import type { SearchParams } from "@/types";

const quantities = new Intl.NumberFormat(DEFAULT_LOCALE);
const reasons: Record<ValuationIssue, string> = {
  invalid_position: "Las referencias de esta posición de inventario requieren revisión.",
  missing_history: "Falta un asiento con secuencia para esta posición.",
  sequence_mismatch: "La secuencia del stock difiere de la del último asiento.",
  quantity_mismatch: "El saldo físico difiere del último saldo de Kardex.",
  unvalued_balance: "El saldo del Kardex carece de valor positivo.",
};

export default async function Page({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const session = await verifySession(Permission.READ_KARDEX);
  const page = parseAsTablePage.parseServerSide((await searchParams).page);
  const { issues, hasNext } = await KardexService.getValuationIssues(session.companyId, page);
  const canReadStock = hasPermission(session.role, Permission.READ_STOCK);
  const pageHref = (targetPage: number) => targetPage === 1
    ? Routes.kardexValuation.path
    : `${Routes.kardexValuation.path}?page=${targetPage}`;

  return (
    <Shell className="min-w-0 px-4 pt-8 sm:px-6 sm:pt-10">
      <div className="mx-auto grid w-full max-w-6xl min-w-0 gap-6">
        <header className="flex flex-wrap items-start justify-between gap-3 border-b pb-7">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Diagnóstico de valoración</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Posiciones con existencias que requieren revisar sus referencias, costo o historial.
            </p>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link href={Routes.kardex.path}>Volver al Kardex</Link>
          </Button>
        </header>

        {issues.length > 0 ? (
          <ul role="list" aria-label="Posiciones por revisar" className="divide-y border-y">
            {issues.map((issue) => (
              <li key={issue.stockId} className="grid min-w-0 items-start gap-3 py-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_auto]">
                <div id={`posicion-${issue.stockId}`} className="min-w-0 wrap-anywhere">
                  <h2 className="font-medium">{issue.productName ?? "Producto no disponible"}</h2>
                  <p className="text-sm text-muted-foreground">
                    {issue.variantName ?? "Variante no disponible"}
                    {issue.variantSku && ` · ${issue.variantSku}`}
                  </p>
                  <p className="text-sm text-muted-foreground">{issue.warehouseName ?? "Almacén no disponible"}</p>
                </div>
                <div className="min-w-0 text-sm">
                  <p>{reasons[issue.issue]}</p>
                  <dl className="mt-2 flex flex-wrap gap-x-4 gap-y-1 tabular-nums">
                    <div className="flex gap-1.5">
                      <dt className="text-muted-foreground">Saldo físico</dt>
                      <dd>{quantities.format(issue.stockQuantity)}</dd>
                    </div>
                    <div className="flex gap-1.5">
                      <dt className="text-muted-foreground">Saldo Kardex</dt>
                      <dd>
                        {issue.issue === "invalid_position" ? "Pendiente de validar"
                          : issue.kardexQuantity === null ? "Sin registro" : quantities.format(issue.kardexQuantity)}
                      </dd>
                    </div>
                    {issue.issue === "sequence_mismatch" && (
                      <div className="flex gap-1.5">
                        <dt className="text-muted-foreground">Secuencia stock / Kardex</dt>
                        <dd>{issue.stockSequence} / {issue.kardexSequence}</dd>
                      </div>
                    )}
                  </dl>
                </div>
                <div className="flex flex-wrap gap-2">
                  {canReadStock && (
                    <Button asChild variant="outline" size="sm">
                      <Link
                        href={{ pathname: Routes.stock.path, query: { stockId: issue.stockId } }}
                        aria-describedby={`posicion-${issue.stockId}`}
                        prefetch={false}
                      >
                        Ver stock
                      </Link>
                    </Button>
                  )}
                  {issue.productId && issue.variantId && issue.warehouseId && (
                    <Button asChild variant="outline" size="sm">
                      <Link
                        href={{ pathname: Routes.kardex.path, query: {
                          kardexProductId: issue.productId,
                          variantId: issue.variantId,
                          warehouseId: issue.warehouseId,
                        } }}
                        aria-describedby={`posicion-${issue.stockId}`}
                        prefetch={false}
                      >
                        Ver Kardex
                      </Link>
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <div className="grid justify-items-start gap-3 border-y py-5 text-sm text-muted-foreground">
            <p>{page > 1 ? "No hay posiciones en esta página." : "Las existencias tienen una valoración respaldada."}</p>
            {page > 1 && (
              <Button asChild size="sm" variant="outline">
                <Link href={pageHref(1)}>Volver a la primera página</Link>
              </Button>
            )}
          </div>
        )}

        {issues.length > 0 && (page > 1 || hasNext) && (
          <nav aria-label="Paginación del diagnóstico" className="flex flex-wrap items-center gap-2">
            {page > 1 && (
              <Button asChild size="sm" variant="outline">
                <Link href={pageHref(page - 1)} prefetch={false}>Anterior</Link>
              </Button>
            )}
            <span className="px-1 text-sm text-muted-foreground" aria-current="page">Página {page}</span>
            {hasNext && (
              <Button asChild size="sm" variant="outline">
                <Link href={pageHref(page + 1)} prefetch={false}>Siguiente</Link>
              </Button>
            )}
          </nav>
        )}
      </div>
    </Shell>
  );
}
