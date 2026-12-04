import { Suspense } from "react";

import { FeatureFlagsProvider } from "@/app/(protected)/dashboard/components/providers/feature-flags-provider";
import { DataTableSkeleton } from "@/components/data-table/data-table-skeleton";
import { Shell } from "@/components/shell";
import { verifySession } from "@/lib/dal";
import { getValidFilters } from "@/lib/data-table";
import { Permission } from "@/lib/rbac/permissions";
import { MembersTable } from "@/models/memberships/components/members-table";
import { MembershipsService } from "@/models/memberships/mvc/service";
import { membersSearchParamsCache } from "@/models/memberships/schemas";
import type { SearchParams } from "@/types";

type Props = {
  searchParams: Promise<SearchParams>;
};

export default async function Page(props: Props) {
  const { companyId } = await verifySession(Permission.READ_USER);

  return (
    <Shell className="min-w-0 px-4 pt-8 sm:px-6 sm:pt-10">
      <header className="col-span-1 border-b pb-7">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Usuarios
        </h1>
      </header>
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
          <UsersTableWrapper {...props} companyId={companyId} />
        </FeatureFlagsProvider>
      </Suspense>
    </Shell>
  );
}

async function UsersTableWrapper({
  searchParams,
  companyId,
}: Props & { companyId: string }) {
  const search = membersSearchParamsCache.parse(await searchParams);
  const validFilters = getValidFilters(search.filters);

  const promises = Promise.all([
    MembershipsService.getAll(companyId, {
      ...search,
      filters: validFilters,
    }),
  ]);

  return <MembersTable promises={promises} />;
}
