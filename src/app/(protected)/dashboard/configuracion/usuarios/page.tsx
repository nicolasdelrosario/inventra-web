import { redirect } from "next/navigation";
import { Suspense } from "react";

import { FeatureFlagsProvider } from "@/app/(protected)/dashboard/components/providers/feature-flags-provider";
import { DataTableSkeleton } from "@/components/data-table/data-table-skeleton";
import { Shell } from "@/components/shell";
import { getSession } from "@/lib/dal";
import { getValidFilters } from "@/lib/data-table";
import { MembersTable } from "@/models/memberships/components/members-table";
import { MembershipsService } from "@/models/memberships/mvc/service";
import { membersSearchParamsCache } from "@/models/memberships/schemas";
import type { SearchParams } from "@/types";

type Props = {
  searchParams: Promise<SearchParams>;
};

export default function Page(props: Props) {
  return (
    <Shell>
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
          <UsersTableWrapper {...props} />
        </FeatureFlagsProvider>
      </Suspense>
    </Shell>
  );
}

async function UsersTableWrapper({ searchParams }: Props) {
  const search = membersSearchParamsCache.parse(await searchParams);
  const validFilters = getValidFilters(search.filters);
  const session = await getSession();

  if (!session?.companyId) redirect("/seleccionar-empresa");

  const promises = Promise.all([
    MembershipsService.getAll(session.companyId, {
      ...search,
      filters: validFilters,
    }),
  ]);

  return <MembersTable promises={promises} />;
}
