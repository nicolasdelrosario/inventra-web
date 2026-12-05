import Link from "next/link";
import { Suspense } from "react";

import { FeatureFlagsProvider } from "@/app/(protected)/dashboard/components/providers/feature-flags-provider";
import { DataTableSkeleton } from "@/components/data-table/data-table-skeleton";
import { Shell } from "@/components/shell";
import { Button } from "@/components/ui/button";
import { ServiceError } from "@/core/errors";
import { Routes } from "@/core/routes";
import { verifySession } from "@/lib/dal";
import { getValidFilters } from "@/lib/data-table";
import { Permission } from "@/lib/rbac/permissions";
import { hasPermission } from "@/lib/rbac/roles";
import { idParamsSchema } from "@/lib/schemas";
import type { LotPosition } from "@/models/lots/components/create-lot-sheet";
import { LotsTable } from "@/models/lots/components/lots-table";
import { LotsService } from "@/models/lots/mvc/service";
import { lotsSearchParamsCache } from "@/models/lots/schemas";
import { ProductsService } from "@/models/products/mvc/service";
import { StocksService } from "@/models/stocks/mvc/service";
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
          Lotes
        </h1>
      </header>
      <Suspense
        fallback={
          <DataTableSkeleton
            columnCount={7}
            filterCount={2}
            cellWidths={["10rem", "12rem", "13rem", "12rem", "8rem", "8rem", "8rem"]}
            shrinkZero
          />
        }
      >
        <FeatureFlagsProvider>
          <LotsTableToggle {...props} />
        </FeatureFlagsProvider>
      </Suspense>
    </Shell>
  );
}

async function LotsTableToggle({ searchParams }: Props) {
  const search = lotsSearchParamsCache.parse(await searchParams);
  const validFilters = getValidFilters(search.filters);
  const session = await verifySession(Permission.READ_BATCH);
  const canReadKardex = hasPermission(session.role, Permission.READ_KARDEX);

  const promises = Promise.all([
    LotsService.getAll({ ...search, filters: validFilters }, session.companyId),
    ProductsService.getFilterOptions(session.companyId),
    WarehousesService.getFilterOptions(session.companyId),
  ]);
  const stockId = idParamsSchema.safeParse({ id: search.stockId }).data?.id;
  const stockPosition = stockId && hasPermission(session.role, Permission.READ_STOCK)
    ? await StocksService.getById(stockId, session.companyId).catch((error: unknown) => {
        if (error instanceof ServiceError) return null;
        throw error;
      })
    : null;
  const positionLabel = stockPosition
    ? [stockPosition.productName, stockPosition.variantName, stockPosition.warehouseName].filter(Boolean).join(" · ")
    : null;
  const createPosition: LotPosition | undefined = stockPosition?.hasLots &&
    stockPosition.productName && stockPosition.variantName && stockPosition.variantSku && stockPosition.warehouseName
    ? {
        productId: stockPosition.productId,
        variantId: stockPosition.variantId,
        warehouseId: stockPosition.warehouseId,
        productName: stockPosition.productName,
        variantName: `${stockPosition.variantName} (${stockPosition.variantSku})`,
        warehouseName: stockPosition.warehouseName,
      }
    : undefined;
  const canCreate = hasPermission(session.role, Permission.CREATE_BATCH) &&
    search.lotId === null && (search.stockId === null || Boolean(createPosition));

  return (
    <>
      {(search.lotId !== null || search.stockId !== null) && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border px-4 py-3">
          <div className="min-w-0">
            <p className="text-sm font-medium">
              {search.stockId !== null ? "Lotes de la posición de stock" : "Vista filtrada por lote"}
            </p>
            {positionLabel && <p className="mt-1 text-sm text-muted-foreground wrap-anywhere">{positionLabel}</p>}
          </div>
          <div className="flex flex-wrap gap-2">
            {stockPosition && (
              <Button asChild size="sm" variant="ghost">
                <Link href={{ pathname: Routes.stock.path, query: { stockId: stockPosition.id } }}>
                  Ver posición de stock
                </Link>
              </Button>
            )}
            {canReadKardex && stockPosition?.productName && stockPosition.variantName && stockPosition.warehouseName && (
              <Button asChild size="sm" variant="ghost">
                <Link href={{ pathname: Routes.kardex.path, query: { stockId: stockPosition.id } }} prefetch={false}>
                  Ver en Kardex
                </Link>
              </Button>
            )}
            <Button asChild size="sm" variant="outline">
              <Link href={Routes.batches.path}>Ver todos los lotes</Link>
            </Button>
          </div>
        </div>
      )}
      <LotsTable
        promises={promises}
        canCreate={canCreate}
        createPosition={createPosition}
        canReadKardex={canReadKardex}
        canUpdate={hasPermission(session.role, Permission.UPDATE_BATCH)}
        canDelete={hasPermission(session.role, Permission.DELETE_BATCH)}
      />
    </>
  );
}
