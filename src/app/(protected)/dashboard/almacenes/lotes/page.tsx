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
import { LotsTable } from "@/models/lots/components/lots-table";
import { LotsService } from "@/models/lots/mvc/service";
import { lotsSearchParamsCache } from "@/models/lots/schemas";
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
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Lotes
        </h1>
      </header>
      <Suspense
        fallback={
          <DataTableSkeleton
            columnCount={7}
            filterCount={2}
            cellWidths={["10rem", "12rem", "13rem", "12rem", "8rem", "8rem", "8rem"]}
            shrinkZero
          />
        }
      >
        <FeatureFlagsProvider>
          <LotsTableToggle {...props} />
        </FeatureFlagsProvider>
      </Suspense>
    </Shell>
  );
}

async function LotsTableToggle({ searchParams }: Props) {
  const search = lotsSearchParamsCache.parse(await searchParams);
  const validFilters = getValidFilters(search.filters);
  const session = await verifySession(Permission.READ_BATCH);

  const promises = Promise.all([
    LotsService.getAll({ ...search, filters: validFilters }, session.companyId),
    ProductsService.get(session.companyId),
    WarehousesService.get(session.companyId),
  ]);

  return (
    <>
      {search.lotId !== null && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border px-4 py-3">
          <p className="text-sm font-medium">Vista filtrada por lote</p>
          <Button asChild size="sm" variant="outline">
            <Link href={Routes.batches.path}>Ver todos los lotes</Link>
          </Button>
        </div>
      )}
      <LotsTable
        promises={promises}
        canCreate={hasPermission(session.role, Permission.CREATE_BATCH)}
        canReadKardex={hasPermission(session.role, Permission.READ_KARDEX)}
        canUpdate={hasPermission(session.role, Permission.UPDATE_BATCH)}
        canDelete={hasPermission(session.role, Permission.DELETE_BATCH)}
      />
    </>
  );
}
