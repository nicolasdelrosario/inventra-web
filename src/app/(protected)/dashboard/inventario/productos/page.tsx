import { redirect } from "next/navigation";
import { Suspense } from "react";

import { FeatureFlagsProvider } from "@/app/(protected)/dashboard/components/providers/feature-flags-provider";
import { DataTableSkeleton } from "@/components/data-table/data-table-skeleton";
import { Shell } from "@/components/shell";
import { verifySession } from "@/lib/dal";
import { getValidFilters } from "@/lib/data-table";
import { Permission } from "@/lib/rbac/permissions";
import { hasPermission } from "@/lib/rbac/roles";
import { canonicalTagFilterUrl } from "@/lib/tag-filter-params";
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
    <Shell className="min-w-0 px-4 pt-8 sm:px-6 sm:pt-10">
      <header className="border-b pb-7">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Productos</h1>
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
          <ProductsTableToggle {...props} />
        </FeatureFlagsProvider>
      </Suspense>
    </Shell>
  );
}

async function ProductsTableToggle({ searchParams }: Props) {
  const params = await searchParams;
  const canonicalUrl = canonicalTagFilterUrl(
    "/dashboard/inventario/productos",
    params
  );
  if (canonicalUrl) redirect(canonicalUrl);
  const search = productsSearchParamsCache.parse(params);
  const validFilters = getValidFilters(search.filters);
  const session = await verifySession(Permission.READ_PRODUCT);

  const promises = Promise.all([
    ProductsService.getAll(
      {
        ...search,
        filters: validFilters,
      },
      session.companyId
    ),
    hasPermission(session.role, Permission.READ_TAGS)
      ? TagsService.get(session.companyId)
      : Promise.resolve([]),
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

  return (
    <ProductsTable
      promises={promises}
      canCreate={hasPermission(session.role, Permission.CREATE_PRODUCT)}
      canUpdate={hasPermission(session.role, Permission.UPDATE_PRODUCT)}
      canDelete={hasPermission(session.role, Permission.DELETE_PRODUCT)}
    />
  );
}
