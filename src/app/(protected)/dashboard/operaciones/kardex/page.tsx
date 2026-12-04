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

export default function Page(props: Props) {
  return (
    <Shell className="min-w-0 px-4 pt-8 sm:px-6 sm:pt-10">
      <header className="border-b pb-7">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Kardex</h1>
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
  const scopes = [
    search.lotId.length > 0 ? "lote" : null,
    search.movementId.length > 0 ? "movimiento" : null,
  ].filter(Boolean);

  const promises = Promise.all([
    KardexService.getAll(
      {
        ...search,
        filters: validFilters,
      },
      session.companyId
    ),
    WarehousesService.get(session.companyId),
    ProductsService.get(session.companyId),
  ]);

  return (
    <>
      {scopes.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border px-4 py-3">
          <p className="text-sm font-medium">Vista filtrada por {scopes.join(" y ")}</p>
          <Button asChild size="sm" variant="outline">
            <Link href={Routes.kardex.path}>Ver todo el kardex</Link>
          </Button>
        </div>
      )}
      <KardexTable
        promises={promises}
        canReadMovement={hasPermission(session.role, Permission.READ_MOVEMENT)}
      />
    </>
  );
}
