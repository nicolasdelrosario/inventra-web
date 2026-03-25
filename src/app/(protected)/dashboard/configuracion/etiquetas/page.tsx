import { redirect } from "next/navigation";
import { Suspense } from "react";

import { FeatureFlagsProvider } from "@/app/(protected)/dashboard/components/providers/feature-flags-provider";
import { TagsTable } from "@/app/(protected)/dashboard/configuracion/etiquetas/components/tags-table";
import { DataTableSkeleton } from "@/components/data-table/data-table-skeleton";
import { Shell } from "@/components/shell";
import { Routes } from "@/core/routes";
import { getSession } from "@/lib/dal";
import { getValidFilters } from "@/lib/data-table";
import { TagsService } from "@/models/tags/mvc/service";
import { tagsSearchParamsCache } from "@/models/tags/schemas";
import { SearchParams } from "@/types";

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
          <TagsTableWrapper {...props} />
        </FeatureFlagsProvider>
      </Suspense>
    </Shell>
  );
}

async function TagsTableWrapper({ searchParams }: Props) {
  const search = tagsSearchParamsCache.parse(await searchParams);
  const validFilters = getValidFilters(search.filters);
  const session = await getSession();

  if (!session || !session?.companyId) redirect(Routes.home.path);

  const promises = Promise.all([
    TagsService.getAll(
      {
        ...search,
        filters: validFilters,
      },
      session.companyId
    ),
  ]);

  return <TagsTable promises={promises} />;
}
