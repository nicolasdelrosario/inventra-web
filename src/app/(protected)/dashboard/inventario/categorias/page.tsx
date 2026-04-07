import { redirect } from "next/navigation";
import { Suspense } from "react";

import { FeatureFlagsProvider } from "@/app/(protected)/dashboard/components/providers/feature-flags-provider";
import { DataTableSkeleton } from "@/components/data-table/data-table-skeleton";
import { Shell } from "@/components/shell";
import { getSession } from "@/lib/dal";
import { getValidFilters } from "@/lib/data-table";
import { CategoriesTable } from "@/models/categories/components/categories-table";
import { CategoriesService } from "@/models/categories/mvc/service";
import { categoriesSearchParamsCache } from "@/models/categories/schemas";
import { TagsService } from "@/models/tags/mvc/service";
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
          <CategoriesTableWrapper {...props} />
        </FeatureFlagsProvider>
      </Suspense>
    </Shell>
  );
}

async function CategoriesTableWrapper({ searchParams }: Props) {
  const search = categoriesSearchParamsCache.parse(await searchParams);
  const validFilters = getValidFilters(search.filters);
  const session = await getSession();

  if (!session || !session?.companyId) redirect("/seleccionar-empresa");

  const promises = Promise.all([
    CategoriesService.getAll(
      {
        ...search,
        filters: validFilters,
      },
      session.companyId
    ),
    TagsService.get(session.companyId),
  ]);

  return <CategoriesTable promises={promises} />;
}
