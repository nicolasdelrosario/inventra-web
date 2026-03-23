import { redirect } from "next/navigation";
import { Suspense } from "react";

import { DataTableSkeleton } from "@/components/data-table/data-table-skeleton";
import { Shell } from "@/components/shell";
import { getSession } from "@/lib/dal";
import { getValidFilters } from "@/lib/data-table";
import { CompanyService } from "@/models/companies/mvc/service";
import { searchParamsCache } from "@/models/users/schemas";
import type { SearchParams } from "@/types";

import { FeatureFlagsProvider } from "../../components/providers/feature-flags-provider";
import { UsersTable } from "./components/users-table";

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
  const search = searchParamsCache.parse(await searchParams);
  const validFilters = getValidFilters(search.filters);
  const session = await getSession();

  if (!session?.companyId) redirect("/seleccionar-empresa");

  const promises = Promise.all([
    CompanyService.getMembers(session.companyId, {
      ...search,
      filters: validFilters,
    }),
  ]);

  return <UsersTable promises={promises} />;
}
