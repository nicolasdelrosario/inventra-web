"use client";

import { use, useMemo } from "react";

import { useFeatureFlags } from "@/app/(protected)/dashboard/components/providers/feature-flags-provider";
import { DataTable } from "@/components/data-table/data-table";
import { DataTableAdvancedToolbar } from "@/components/data-table/data-table-advanced-toolbar";
import { DataTableFilterList } from "@/components/data-table/data-table-filter-list";
import { DataTableFilterMenu } from "@/components/data-table/data-table-filter-menu";
import { DataTableSortList } from "@/components/data-table/data-table-sort-list";
import { DataTableToolbar } from "@/components/data-table/data-table-toolbar";
import { TableExportActions } from "@/components/data-table/table-export-actions";
import { TypographySmall } from "@/components/typography";
import { useDataTable } from "@/hooks/use-data-table";
import { LotsService } from "@/models/lots/mvc/service";
import { getMovementItemsTableColumns } from "@/models/movement-items/components/movement-items-table-columns";
import { MovementItemsService } from "@/models/movement-items/mvc/service";
import { ProductsService } from "@/models/products/mvc/service";
import { QueryKeys } from "@/types/data-table";

type MovementItems = Awaited<
  ReturnType<typeof MovementItemsService.getByMovement>
>;
type Products = Awaited<ReturnType<typeof ProductsService.get>>;
type Lots = Awaited<ReturnType<typeof LotsService.get>>;

type Props = {
  promises: Promise<[MovementItems, Products, Lots]>;
  queryKeys?: Partial<QueryKeys>;
  movementId: string;
};

export function MovementItemsTable({ promises, queryKeys, movementId }: Props) {
  const { enableAdvancedFilter, filterFlag } = useFeatureFlags();
  const [{ data, pageCount }, products, lots] = use(promises);

  const columns = useMemo(
    () => getMovementItemsTableColumns({ products, lots }),
    [products, lots]
  );

  const { table, shallow, debounceMs, throttleMs } = useDataTable({
    data,
    columns,
    pageCount,
    enableAdvancedFilter,
    initialState: {
      sorting: [{ id: "createdAt", desc: true }],
      columnPinning: { right: ["actions"] },
    },
    queryKeys,
    getRowId: (originalRow) => originalRow.id,
    shallow: false,
    clearOnDefault: false,
  });

  return (
    <>
      <div className="flex items-center border-b px-4 py-3">
        <TypographySmall>Items</TypographySmall>
      </div>

      <DataTable table={table}>
        {enableAdvancedFilter ? (
          <DataTableAdvancedToolbar table={table}>
            <TableExportActions
              table={table}
              resource="movementItems"
              filename="partidas-movimiento"
              scopeId={movementId}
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
            <TableExportActions
              table={table}
              resource="movementItems"
              filename="partidas-movimiento"
              scopeId={movementId}
            />
            <DataTableSortList table={table} align="end" />
          </DataTableToolbar>
        )}
      </DataTable>
    </>
  );
}
