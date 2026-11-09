import { Suspense } from "react";

import { FeatureFlagsProvider } from "@/app/(protected)/dashboard/components/providers/feature-flags-provider";
import { DataTableSkeleton } from "@/components/data-table/data-table-skeleton";
import { Shell } from "@/components/shell";
import { verifySession } from "@/lib/dal";
import { getValidFilters } from "@/lib/data-table";
import { Permission } from "@/lib/rbac/permissions";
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
    <Shell>
      <h1 className="w-full text-2xl font-semibold tracking-tight">Lotes</h1>
      <Suspense
        fallback={
          <DataTableSkeleton
            columnCount={6}
            filterCount={2}
            cellWidths={["10rem", "12rem", "12rem", "8rem", "8rem", "8rem"]}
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

  return <LotsTable promises={promises} />;
}
