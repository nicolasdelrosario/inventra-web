import { Suspense } from "react";

import { FeatureFlagsProvider } from "@/app/(protected)/dashboard/components/providers/feature-flags-provider";
import { DataTableSkeleton } from "@/components/data-table/data-table-skeleton";
import { Shell } from "@/components/shell";
import { verifySession } from "@/lib/dal";
import { getValidFilters } from "@/lib/data-table";
import { Permission } from "@/lib/rbac/permissions";
import { hasPermission } from "@/lib/rbac/roles";
import { MembershipsService } from "@/models/memberships/mvc/service";
import { MovementsTable } from "@/models/movements/components/movements-table";
import { MovementsService } from "@/models/movements/mvc/service";
import { movementsSearchParamsCache } from "@/models/movements/schemas";
import { WarehousesService } from "@/models/warehouses/mvc/service";
import { SearchParams } from "@/types";

type Props = {
  searchParams: Promise<SearchParams>;
};

export default function Page(props: Props) {
  return (
    <Shell className="min-w-0 px-4 pt-8 sm:px-6 sm:pt-10">
      <header className="border-b pb-7">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Movimientos</h1>
      </header>
      <Suspense
        fallback={
          <DataTableSkeleton
            columnCount={6}
            filterCount={2}
            cellWidths={["8rem", "12rem", "12rem", "12rem", "10rem", "10rem"]}
            shrinkZero
          />
        }
      >
        <FeatureFlagsProvider>
          <MovementsTableToggle {...props} />
        </FeatureFlagsProvider>
      </Suspense>
    </Shell>
  );
}

async function MovementsTableToggle({ searchParams }: Props) {
  const search = movementsSearchParamsCache.parse(await searchParams);
  const validFilters = getValidFilters(search.filters);
  const session = await verifySession(Permission.READ_MOVEMENT);

  const promises = Promise.all([
    MovementsService.getAll(
      { ...search, filters: validFilters },
      session.companyId
    ),
    WarehousesService.getFilterOptions(session.companyId),
    hasPermission(session.role, Permission.READ_USER)
      ? MembershipsService.get(session.companyId)
      : Promise.resolve([]),
  ]);

  return (
    <MovementsTable
      key={`${session.companyId}:${session.userId}`}
      promises={promises}
      canCreate={hasPermission(session.role, Permission.CREATE_MOVEMENT)}
      movementStorageKey={`inventra:movement:${session.companyId}:${session.userId}`}
    />
  );
}
