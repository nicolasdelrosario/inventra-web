import { Suspense } from "react";

import { FeatureFlagsProvider } from "@/app/(protected)/dashboard/components/providers/feature-flags-provider";
import { DataTableSkeleton } from "@/components/data-table/data-table-skeleton";
import { Shell } from "@/components/shell";
import { verifySession } from "@/lib/dal";
import { getValidFilters } from "@/lib/data-table";
import { Permission } from "@/lib/rbac/permissions";
import { hasPermission } from "@/lib/rbac/roles";
import { MembershipsService } from "@/models/memberships/mvc/service";
import { WarehousesTable } from "@/models/warehouses/components/warehouses-table";
import { WarehousesService } from "@/models/warehouses/mvc/service";
import { warehousesSearchParamsCache } from "@/models/warehouses/schemas";
import { SearchParams } from "@/types";

type Props = {
  searchParams: Promise<SearchParams>;
};

export default function Page(props: Props) {
  return (
    <Shell className="min-w-0 px-4 pt-8 sm:px-6 sm:pt-10">
      <header className="border-b pb-7">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Mis almacenes</h1>
      </header>
      <Suspense
        fallback={
          <DataTableSkeleton
            columnCount={6}
            filterCount={2}
            cellWidths={["10rem", "15rem", "10rem", "10rem", "10rem", "6rem"]}
            shrinkZero
          />
        }
      >
        <FeatureFlagsProvider>
          <WarehousesTableWrapper {...props} />
        </FeatureFlagsProvider>
      </Suspense>
    </Shell>
  );
}

async function WarehousesTableWrapper({ searchParams }: Props) {
  const search = warehousesSearchParamsCache.parse(await searchParams);
  const validFilters = getValidFilters(search.filters);

  const session = await verifySession(Permission.READ_WAREHOUSE);

  const promises = Promise.all([
    WarehousesService.getAll(
      {
        ...search,
        filters: validFilters,
      },
      session.companyId
    ),
    hasPermission(session.role, Permission.READ_USER)
      ? MembershipsService.get(session.companyId)
      : Promise.resolve([]),
  ]);

  return <WarehousesTable promises={promises} />;
}
