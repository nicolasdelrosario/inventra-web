import { Suspense } from "react";

import { FeatureFlagsProvider } from "@/app/(protected)/dashboard/components/providers/feature-flags-provider";
import { DataTableSkeleton } from "@/components/data-table/data-table-skeleton";
import { Shell } from "@/components/shell";
import { verifySession } from "@/lib/dal";
import { getValidFilters } from "@/lib/data-table";
import { Permission } from "@/lib/rbac/permissions";
import { hasPermission } from "@/lib/rbac/roles";
import { SuppliersTable } from "@/models/suppliers/components/suppliers-table";
import { SuppliersService } from "@/models/suppliers/mvc/service";
import { suppliersSearchParamsCache } from "@/models/suppliers/schemas";
import { SearchParams } from "@/types";

type Props = {
  searchParams: Promise<SearchParams>;
};

export default function Page(props: Props) {
  return (
    <Shell>
      <h1 className="w-full text-2xl font-semibold tracking-tight">Proveedores</h1>
      <Suspense
        fallback={
          <DataTableSkeleton
            columnCount={6}
            filterCount={2}
            cellWidths={["10rem", "15rem", "15rem", "10rem", "6rem", "6rem"]}
            shrinkZero
          />
        }
      >
        <FeatureFlagsProvider>
          <SuppliersTableWrapper {...props} />
        </FeatureFlagsProvider>
      </Suspense>
    </Shell>
  );
}

async function SuppliersTableWrapper({ searchParams }: Props) {
  const search = suppliersSearchParamsCache.parse(await searchParams);
  const validFilters = getValidFilters(search.filters);
  const session = await verifySession(Permission.READ_SUPPLIER);

  const promises = Promise.all([
    SuppliersService.getAll(
      {
        ...search,
        filters: validFilters,
      },
      session.companyId
    ),
  ]);

  return (
    <SuppliersTable
      promises={promises}
      canWriteAttachments={hasPermission(session.role, Permission.UPDATE_SUPPLIER)}
    />
  );
}
