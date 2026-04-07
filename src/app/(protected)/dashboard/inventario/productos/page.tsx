import { redirect } from "next/navigation";
import { Suspense } from "react";

import { FeatureFlagsProvider } from "@/app/(protected)/dashboard/components/providers/feature-flags-provider";
import { DataTableSkeleton } from "@/components/data-table/data-table-skeleton";
import { Shell } from "@/components/shell";
import { Routes } from "@/core/routes";
import { getSession } from "@/lib/dal";
import { getValidFilters } from "@/lib/data-table";
import { CategoriesService } from "@/models/categories/mvc/service";
import { ProductsTable } from "@/models/products/components/products-table";
import { ProductsService } from "@/models/products/mvc/service";
import { productsSearchParamsCache } from "@/models/products/schemas";
import { TagsService } from "@/models/tags/mvc/service";
import { UnitsOfMeasureService } from "@/models/units-of-measure/mvc/service";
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
          <ProductsTableToggle {...props} />
        </FeatureFlagsProvider>
      </Suspense>
    </Shell>
  );
}

async function ProductsTableToggle({ searchParams }: Props) {
  const search = productsSearchParamsCache.parse(await searchParams);
  const validFilters = getValidFilters(search.filters);
  const session = await getSession();

  if (!session || !session?.companyId) redirect(Routes.home.path);

  const promises = Promise.all([
    ProductsService.getAll(
      {
        ...search,
        filters: validFilters,
      },
      session.companyId
    ),
    TagsService.get(session.companyId),
    CategoriesService.get(session.companyId),
    UnitsOfMeasureService.get(session.companyId),
  ]);

  console.log(
    await ProductsService.getAll(
      {
        ...search,
        filters: validFilters,
      },
      session.companyId
    )
  );

  return <ProductsTable promises={promises} />;
}
