import { Suspense } from "react";

import { FeatureFlagsProvider } from "@/app/(protected)/dashboard/components/providers/feature-flags-provider";
import { DataTableSkeleton } from "@/components/data-table/data-table-skeleton";
import { Shell } from "@/components/shell";
import { verifySession } from "@/lib/dal";
import { getValidFilters } from "@/lib/data-table";
import { Permission } from "@/lib/rbac/permissions";
import { KardexTable } from "@/models/kardex/components/kardex-table";
import { KardexService } from "@/models/kardex/mvc/service";
import { kardexSearchParamsCache } from "@/models/kardex/schemas";
import { ProductsService } from "@/models/products/mvc/service";
import { WarehousesService } from "@/models/warehouses/mvc/service";
import { SearchParams } from "@/types";

type Props = {
  searchParams: Promise<SearchParams>;
};

export default function Page(props: Props) {
  return (
    <Shell>
      <h1 className="w-full text-2xl font-semibold tracking-tight">Kardex</h1>
      <Suspense
        fallback={
          <DataTableSkeleton columnCount={8} filterCount={3} shrinkZero />
        }
      >
        <FeatureFlagsProvider>
          <KardexTableToggle {...props} />
        </FeatureFlagsProvider>
      </Suspense>
    </Shell>
  );
}

async function KardexTableToggle({ searchParams }: Props) {
  const search = kardexSearchParamsCache.parse(await searchParams);

  const validFilters = getValidFilters(search.filters);

  const session = await verifySession(Permission.READ_KARDEX);

  const promises = Promise.all([
    KardexService.getAll(
      {
        ...search,
        filters: validFilters,
      },
      session.companyId
    ),
    WarehousesService.get(session.companyId),
    ProductsService.get(session.companyId),
  ]);

  return <KardexTable promises={promises} />;
}
