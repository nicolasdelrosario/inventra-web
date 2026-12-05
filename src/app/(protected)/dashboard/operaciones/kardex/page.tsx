import Link from "next/link";
import { Suspense } from "react";

import { FeatureFlagsProvider } from "@/app/(protected)/dashboard/components/providers/feature-flags-provider";
import { DataTableSkeleton } from "@/components/data-table/data-table-skeleton";
import { Shell } from "@/components/shell";
import { Button } from "@/components/ui/button";
import { Routes } from "@/core/routes";
import { verifySession } from "@/lib/dal";
import { getValidFilters } from "@/lib/data-table";
import { Permission } from "@/lib/rbac/permissions";
import { hasPermission } from "@/lib/rbac/roles";
import { KardexTable } from "@/models/kardex/components/kardex-table";
import { KardexService } from "@/models/kardex/mvc/service";
import { kardexSearchParamsCache } from "@/models/kardex/schemas";
import { ProductsService } from "@/models/products/mvc/service";
import { WarehousesService } from "@/models/warehouses/mvc/service";
import { SearchParams } from "@/types";

type Props = {
  searchParams: Promise<SearchParams>;
};

export default async function Page(props: Props) {
  await verifySession(Permission.READ_KARDEX);
  return (
    <Shell className="min-w-0 px-4 pt-8 sm:px-6 sm:pt-10">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b pb-7">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Kardex</h1>
        <nav aria-label="Diagnósticos de Kardex" className="flex flex-wrap gap-2">
          <Button asChild size="sm" variant="outline">
            <Link href={Routes.kardexDiagnostics.path} prefetch={false}>Diagnóstico de saldos</Link>
          </Button>
          <Button asChild size="sm" variant="outline">
            <Link href={Routes.kardexValuation.path} prefetch={false}>Diagnóstico de valoración</Link>
          </Button>
        </nav>
      </header>
      <Suspense
        fallback={
          <DataTableSkeleton columnCount={8} filterCount={3} shrinkZero />
        }
      >
        <FeatureFlagsProvider>
          <KardexTableToggle {...props} />
        </FeatureFlagsProvider>
      </Suspense>
    </Shell>
  );
}

async function KardexTableToggle({ searchParams }: Props) {
  const search = kardexSearchParamsCache.parse(await searchParams);

  const validFilters = getValidFilters(search.filters);

  const session = await verifySession(Permission.READ_KARDEX);
  const promises = Promise.all([
    KardexService.getAll(
      {
        ...search,
        filters: validFilters,
      },
      session.companyId
    ),
    WarehousesService.getFilterOptions(session.companyId),
    ProductsService.getFilterOptions(session.companyId),
  ]);
  const scopedProduct = search.kardexProductId !== null
    ? await ProductsService.getNameById(search.kardexProductId, session.companyId)
    : undefined;
  const scopes = [
    search.stockId !== null ? "posición de stock" : null,
    search.kardexProductId !== null ? (scopedProduct ? `producto ${scopedProduct}` : "producto") : null,
    search.lotId.length > 0 ? "lote" : null,
    search.movementId.length > 0 ? "movimiento" : null,
  ].filter(Boolean);
  const scopeLabel = scopedProduct && scopes.length === 1
    ? `Kardex de ${scopedProduct}`
    : `Vista filtrada por ${scopes.join(" y ")}`;
  const productHref = scopedProduct && hasPermission(session.role, Permission.READ_PRODUCT)
    ? `${Routes.products.path}/${search.kardexProductId}`
    : undefined;

  return (
    <>
      {scopes.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border px-4 py-3">
          <p className="min-w-0 text-sm font-medium wrap-anywhere">{scopeLabel}</p>
          <div className="flex flex-wrap gap-2">
            {productHref && (
              <Button asChild size="sm" variant="ghost">
                <Link href={productHref}>Ficha del producto</Link>
              </Button>
            )}
            <Button asChild size="sm" variant="outline">
              <Link href={Routes.kardex.path}>Ver todo el kardex</Link>
            </Button>
          </div>
        </div>
      )}
      <KardexTable
        promises={promises}
        canReadMovement={hasPermission(session.role, Permission.READ_MOVEMENT)}
      />
    </>
  );
}
