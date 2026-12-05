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
import type { SearchParams } from "@/types";

const quantities = new Intl.NumberFormat(DEFAULT_LOCALE);
const reasons = {
  legacy_kardex_sequence: "Asiento histórico sin secuencia",
  stock_kardex_quantity: "El saldo físico difiere del saldo de Kardex",
  stock_lots_quantity: "El saldo físico difiere del total de los lotes",
};

export default async function Page({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const session = await verifySession(Permission.READ_KARDEX);
  const page = parseAsTablePage.parseServerSide((await searchParams).page);
  const { data, pageCount } = await KardexService.getDiagnostics(session.companyId, { page, perPage: 20 });
  const canReadStock = hasPermission(session.role, Permission.READ_STOCK);
  const canReadLots = hasPermission(session.role, Permission.READ_BATCH);
  const pageUnavailable = pageCount > 0 && page > pageCount;
  const pageHref = (target: number) =>
    `${Routes.kardexDiagnostics.path}${target === 1 ? "" : `?page=${target}`}#resultados-saldos`;

  return (
    <Shell className="min-w-0 px-4 pt-8 sm:px-6 sm:pt-10">
      <div className="mx-auto grid w-full max-w-6xl min-w-0 gap-6">
        <header className="flex flex-wrap items-start justify-between gap-3 border-b pb-7">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Diagnóstico de saldos</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Diferencias entre stock, lotes y Kardex. Consulta de solo lectura.
            </p>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link href={Routes.kardex.path}>Volver al Kardex</Link>
          </Button>
        </header>

        {data.length ? (
          <ul
            id="resultados-saldos"
            role="list"
            tabIndex={-1}
            aria-label="Descuadres y asientos por revisar"
            className="scroll-mt-20 divide-y rounded-sm border-y focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
          >
            {data.map((diagnostic) => {
              const position = {
                productId: diagnostic.product_id,
                variantId: diagnostic.variant_id,
                warehouseId: diagnostic.warehouse_id,
              };
              const key = diagnostic.kardex_id ?? `${diagnostic.code}-${position.productId}-${position.variantId}-${position.warehouseId}`;
              const contextId = `saldo-${key}`;
              const hasPosition = diagnostic.product_name && diagnostic.variant_name && diagnostic.warehouse_name;
              const lotMismatch = diagnostic.code === "stock_lots_quantity";
              const otherBalance = diagnostic.lot_quantity ?? diagnostic.kardex_quantity;

              return (
                <li key={key} className="grid min-w-0 items-start gap-3 py-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_auto]">
                  <div id={contextId} className="min-w-0 wrap-anywhere">
                    <h2 className="font-medium">{diagnostic.product_name ?? "Producto no disponible"}</h2>
                    <p className="text-sm text-muted-foreground">
                      {diagnostic.variant_name ?? "Variante no disponible"}
                      {diagnostic.variant_sku && ` · ${diagnostic.variant_sku}`}
                    </p>
                    <p className="text-sm text-muted-foreground">{diagnostic.warehouse_name ?? "Almacén no disponible"}</p>
                  </div>
                  <div className="min-w-0 text-sm">
                    <p>{reasons[diagnostic.code]}</p>
                    {otherBalance !== null && (
                      <dl className="mt-2 flex flex-wrap gap-x-4 gap-y-1 tabular-nums">
                        <div className="flex flex-wrap gap-x-1.5">
                          <dt className="text-muted-foreground">Saldo físico</dt>
                          <dd>{diagnostic.stock_quantity === null ? "Sin posición" : quantities.format(diagnostic.stock_quantity)}</dd>
                        </div>
                        <div className="flex flex-wrap gap-x-1.5">
                          <dt className="text-muted-foreground">{lotMismatch ? "Saldo en lotes" : "Saldo de Kardex"}</dt>
                          <dd>{quantities.format(BigInt(otherBalance))}</dd>
                        </div>
                      </dl>
                    )}
                  </div>
                  {hasPosition && (
                    <div className="flex flex-wrap gap-2">
                      {canReadStock && diagnostic.stock_id && (
                        <Button asChild size="sm" variant="outline">
                          <Link href={{ pathname: Routes.stock.path, query: { stockId: diagnostic.stock_id } }} aria-describedby={contextId} prefetch={false}>
                            Ver stock
                          </Link>
                        </Button>
                      )}
                      {lotMismatch ? canReadLots && (
                        <Button asChild size="sm" variant="outline">
                          <Link href={{ pathname: Routes.batches.path, query: position }} aria-describedby={contextId} prefetch={false}>
                            Ver lotes
                          </Link>
                        </Button>
                      ) : (
                        <Button asChild size="sm" variant="outline">
                          <Link href={{ pathname: Routes.kardex.path, query: { ...position, kardexProductId: position.productId } }} aria-describedby={contextId} prefetch={false}>
                            Ver Kardex
                          </Link>
                        </Button>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="grid justify-items-start gap-3 border-y py-5 text-sm text-muted-foreground">
            <p role="status">
              {pageUnavailable ? "Esta página ya no está disponible." : "No se encontraron descuadres ni asientos sin secuencia."}
            </p>
            {pageUnavailable && (
              <Button asChild size="sm" variant="outline">
                <Link href={pageHref(pageCount)} prefetch={false}>Ir a la página {pageCount}</Link>
              </Button>
            )}
          </div>
        )}

        {data.length > 0 && pageCount > 1 && (
          <nav aria-label="Paginación del diagnóstico de saldos" className="flex flex-wrap items-center gap-2">
            {page > 1 && (
              <Button asChild size="sm" variant="outline"><Link href={pageHref(page - 1)} prefetch={false}>Anterior</Link></Button>
            )}
            <span className="px-1 text-sm text-muted-foreground" aria-current="page">Página {page} de {pageCount}</span>
            {page < pageCount && (
              <Button asChild size="sm" variant="outline"><Link href={pageHref(page + 1)} prefetch={false}>Siguiente</Link></Button>
            )}
          </nav>
        )}
      </div>
    </Shell>
  );
}
