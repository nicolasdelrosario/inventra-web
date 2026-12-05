"use client";

import { use, useMemo, useState } from "react";

import { useFeatureFlags } from "@/app/(protected)/dashboard/components/providers/feature-flags-provider";
import { DataTable } from "@/components/data-table/data-table";
import { DataTableAdvancedToolbar } from "@/components/data-table/data-table-advanced-toolbar";
import { DataTableFilterList } from "@/components/data-table/data-table-filter-list";
import { DataTableFilterMenu } from "@/components/data-table/data-table-filter-menu";
import { DataTableSelectionActions } from "@/components/data-table/data-table-selection-actions";
import { DataTableSortList } from "@/components/data-table/data-table-sort-list";
import { DataTableToolbar } from "@/components/data-table/data-table-toolbar";
import { useDataTable } from "@/hooks/use-data-table";
import type { ProductsService } from "@/models/products/mvc/service";
import { AdjustStockSheet } from "@/models/stocks/components/adjust-stock-sheet";
import {
  getStockTableColumns,
  type StockRowAction,
} from "@/models/stocks/components/stock-table-columns";
import { StockTableToolbarActions } from "@/models/stocks/components/stock-table-toolbar-actions";
import { TransferStockSheet } from "@/models/stocks/components/transfer-stock-sheet";
import type { StocksService } from "@/models/stocks/mvc/service";
import type { WarehousesService } from "@/models/warehouses/mvc/service";
import type { QueryKeys } from "@/types/data-table";

type Stocks = Awaited<ReturnType<typeof StocksService.getAll>>;
type Products = Awaited<ReturnType<typeof ProductsService.getFilterOptions>>;
type Warehouses = Awaited<ReturnType<typeof WarehousesService.getFilterOptions>>;

type Props = {
  promises: Promise<[Stocks, Products, Warehouses]>;
  canAdjust: boolean;
  canReadLots: boolean;
  canReadKardex: boolean;
  canTransfer: boolean;
  adjustmentStorageKey: string;
  transferStorageKey: string;
  queryKeys?: Partial<QueryKeys>;
};

export function StockTable({
  canAdjust,
  canReadLots,
  canReadKardex,
  canTransfer,
  adjustmentStorageKey,
  transferStorageKey,
  promises,
  queryKeys,
}: Props) {
  const { enableAdvancedFilter, filterFlag } = useFeatureFlags();
  const [{ data, pageCount }, products, warehouses] = use(promises);

  const [rowAction, setRowAction] = useState<StockRowAction | null>(null);

  const columns = useMemo(
    () =>
      getStockTableColumns({
        products,
        warehouses,
        canAdjust,
        canReadLots,
        canReadKardex,
        canTransfer,
        setRowAction,
      }),
    [canAdjust, canReadLots, canReadKardex, canTransfer, products, warehouses]
  );

  const { table, shallow, debounceMs, throttleMs } = useDataTable({
    data,
    columns,
    pageCount,
    enableAdvancedFilter,
    initialState: {
      sorting: [{ id: "updatedAt", desc: true }],
      columnPinning: { right: ["actions"] },
    },
    queryKeys,
    getRowId: (originalRow) => originalRow.id,
    shallow: false,
    clearOnDefault: false,
  });

  return (
    <>
      <DataTable
        label="Control de stock"
        table={table}
        actionBar={<DataTableSelectionActions table={table} filename="stock" />}
      >
        {enableAdvancedFilter ? (
          <DataTableAdvancedToolbar table={table}>
            <StockTableToolbarActions
              table={table}
              canAdjust={canAdjust}
              canTransfer={canTransfer}
              adjustmentStorageKey={adjustmentStorageKey}
              transferStorageKey={transferStorageKey}
            />
            <DataTableSortList table={table} align="start" />
            {filterFlag === "advancedFilters" ? (
              <DataTableFilterList
                table={table}
                shallow={shallow}
                debounceMs={debounceMs}
                throttleMs={throttleMs}
                align="start"
              />
            ) : (
              <DataTableFilterMenu
                table={table}
                shallow={shallow}
                debounceMs={debounceMs}
                throttleMs={throttleMs}
              />
            )}
          </DataTableAdvancedToolbar>
        ) : (
          <DataTableToolbar table={table}>
            <StockTableToolbarActions
              table={table}
              canAdjust={canAdjust}
              canTransfer={canTransfer}
              adjustmentStorageKey={adjustmentStorageKey}
              transferStorageKey={transferStorageKey}
            />
            <DataTableSortList table={table} align="end" />
          </DataTableToolbar>
        )}
      </DataTable>
      {canAdjust && (
        <AdjustStockSheet
          key={`adjust-${rowAction?.row.original.id ?? "none"}`}
          triggerId={`stock-actions-${rowAction?.row.original.id}`}
          storageKey={adjustmentStorageKey}
          open={rowAction?.variant === "adjust"}
          onOpenChange={() => setRowAction(null)}
          stock={rowAction?.row.original ?? null}
        />
      )}
      {canTransfer && (
        <TransferStockSheet
          key={`transfer-${rowAction?.row.original.id ?? "none"}`}
          triggerId={`stock-actions-${rowAction?.row.original.id}`}
          open={rowAction?.variant === "transfer"}
          storageKey={transferStorageKey}
          onOpenChange={() => setRowAction(null)}
          stock={rowAction?.row.original ?? null}
        />
      )}
    </>
  );
}
