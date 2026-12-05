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
import { getMovementItemsTableColumns } from "@/models/movement-items/components/movement-items-table-columns";
import type { MovementItemsService } from "@/models/movement-items/mvc/service";
import { QueryKeys } from "@/types/data-table";

type MovementItems = Awaited<
  ReturnType<typeof MovementItemsService.getByMovement>
>;
type FilterOptions = Awaited<ReturnType<typeof MovementItemsService.getFilterOptions>>;

type Props = {
  promises: Promise<[MovementItems, FilterOptions]>;
  queryKeys?: Partial<QueryKeys>;
  movementId: string;
  canReadKardex: boolean;
};

export function MovementItemsTable({ promises, queryKeys, movementId, canReadKardex }: Props) {
  const { enableAdvancedFilter, filterFlag } = useFeatureFlags();
  const [{ data, pageCount }, options] = use(promises);

  const columns = useMemo(
    () => getMovementItemsTableColumns(options, canReadKardex),
    [options, canReadKardex]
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
        <TypographySmall>Partidas</TypographySmall>
      </div>

      <DataTable label="Partidas del movimiento" table={table}>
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
