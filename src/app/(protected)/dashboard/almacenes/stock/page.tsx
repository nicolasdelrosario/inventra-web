import Link from "next/link";
import { Suspense } from "react";

import { FeatureFlagsProvider } from "@/app/(protected)/dashboard/components/providers/feature-flags-provider";
import { DataTableSkeleton } from "@/components/data-table/data-table-skeleton";
import { Shell } from "@/components/shell";
import { Button } from "@/components/ui/button";
import { Routes } from "@/core/routes";
import { verifySession } from "@/lib/dal";
import { getValidFilters } from "@/lib/data-table";
import { Permission } from "@/lib/rbac/permissions";
import { hasPermission } from "@/lib/rbac/roles";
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
    <Shell className="min-w-0 px-4 pt-8 sm:px-6 sm:pt-10">
      <header className="border-b pb-7">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Control de stock
        </h1>
        <p id="stock-transferable-help" className="mt-2 text-sm text-muted-foreground">
          El saldo transferible está limitado por las unidades sin reservar y por los lotes vigentes.
        </p>
      </header>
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
  const products = ProductsService.getFilterOptions(session.companyId);

  const promises = Promise.all([
    StocksService.getAll(
      {
        ...search,
        filters: validFilters,
      },
      session.companyId
    ),
    products,
    WarehousesService.getFilterOptions(session.companyId),
  ]);
  const scopedProduct = search.stockProductId !== null
    ? await ProductsService.getNameById(search.stockProductId, session.companyId)
    : undefined;
  const scopeLabel = search.stockId !== null
    ? "Vista filtrada por posición de stock"
    : scopedProduct ? `Stock de ${scopedProduct}` : "Vista filtrada por producto";
  const productHref = scopedProduct && hasPermission(session.role, Permission.READ_PRODUCT)
    ? `${Routes.products.path}/${search.stockProductId}`
    : undefined;

  return (
    <>
      {(search.stockId !== null || search.stockProductId !== null) && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border px-4 py-3">
          <p className="min-w-0 text-sm font-medium wrap-anywhere">{scopeLabel}</p>
          <div className="flex flex-wrap gap-2">
            {productHref && (
              <Button asChild size="sm" variant="ghost">
                <Link href={productHref}>Ficha del producto</Link>
              </Button>
            )}
            <Button asChild size="sm" variant="outline">
              <Link href={Routes.stock.path}>Ver todo el stock</Link>
            </Button>
          </div>
        </div>
      )}
      <StockTable
        key={`${session.companyId}:${session.userId}`}
        promises={promises}
        canAdjust={hasPermission(session.role, Permission.ADJUST_STOCK)}
        canReadLots={hasPermission(session.role, Permission.READ_BATCH)}
        canReadKardex={hasPermission(session.role, Permission.READ_KARDEX)}
        canTransfer={hasPermission(session.role, Permission.TRANSFER_STOCK)}
        adjustmentStorageKey={`inventra:adjustment:${session.companyId}:${session.userId}`}
        transferStorageKey={`inventra:transfer:${session.companyId}:${session.userId}`}
      />
    </>
  );
}
