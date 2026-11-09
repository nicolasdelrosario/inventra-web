import { Suspense } from "react";

import { FeatureFlagsProvider } from "@/app/(protected)/dashboard/components/providers/feature-flags-provider";
import { DataTableSkeleton } from "@/components/data-table/data-table-skeleton";
import { Shell } from "@/components/shell";
import { verifySession } from "@/lib/dal";
import { getValidFilters } from "@/lib/data-table";
import { Permission } from "@/lib/rbac/permissions";
import { ProductsService } from "@/models/products/mvc/service";
import { StockTable } from "@/models/stocks/components/stock-table";
import { StocksService } from "@/models/stocks/mvc/service";
import { stockSearchParamsCache } from "@/models/stocks/schemas";
import { WarehousesService } from "@/models/warehouses/mvc/service";
import { SearchParams } from "@/types";

type Props = {
  searchParams: Promise<SearchParams>;
};

export default function Page(props: Props) {
  return (
    <Shell>
      <h1 className="w-full text-2xl font-semibold tracking-tight">Control de stock</h1>
      <Suspense
        fallback={
          <DataTableSkeleton
            columnCount={7}
            filterCount={4}
            cellWidths={["10rem", "15rem", "15rem", "10rem", "6rem", "6rem"]}
            shrinkZero
          />
        }
      >
        <FeatureFlagsProvider>
          <StocksTableWrapper {...props} />
        </FeatureFlagsProvider>
      </Suspense>
    </Shell>
  );
}

async function StocksTableWrapper({ searchParams }: Props) {
  const search = stockSearchParamsCache.parse(await searchParams);
  const validFilters = getValidFilters(search.filters);
  const session = await verifySession(Permission.READ_STOCK);

  const promises = Promise.all([
    StocksService.getAll(
      {
        ...search,
        filters: validFilters,
      },
      session.companyId
    ),
    ProductsService.get(session.companyId),
    WarehousesService.get(session.companyId),
  ]);

  return <StockTable promises={promises} />;
}
