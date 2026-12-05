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
import { MembershipsService } from "@/models/memberships/mvc/service";
import { getMovementsTableColumns } from "@/models/movements/components/movements-table-columns";
import { MovementsTableToolbarActions } from "@/models/movements/components/movements-table-toolbar-actions";
import { MovementsService } from "@/models/movements/mvc/service";
import type { WarehousesService } from "@/models/warehouses/mvc/service";
import { DataTableRowAction, QueryKeys } from "@/types/data-table";

type Movements = Awaited<ReturnType<typeof MovementsService.getAll>>;
type Members = Awaited<ReturnType<typeof MembershipsService.get>>;
type Warehouses = Awaited<ReturnType<typeof WarehousesService.getFilterOptions>>;
type Movement = Movements["data"][number];

type Props = {
  promises: Promise<[Movements, Warehouses, Members]>;
  canCreate: boolean;
  movementStorageKey: string;
  queryKeys?: Partial<QueryKeys>;
};

export function MovementsTable({ promises, canCreate, movementStorageKey, queryKeys }: Props) {
  const { enableAdvancedFilter, filterFlag } = useFeatureFlags();

  const [{ data, pageCount }, warehouses, members] = use(promises);

  const [, setRowAction] = useState<DataTableRowAction<Movement> | null>(null);

  const columns = useMemo(
    () =>
      getMovementsTableColumns({
        members,
        warehouses: warehouses ?? [],
        setRowAction,
      }),
    [members, warehouses]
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
    <DataTable
      label="Movimientos"
      table={table}
      actionBar={<DataTableSelectionActions table={table} filename="movimientos" />}
    >
      {enableAdvancedFilter ? (
        <DataTableAdvancedToolbar table={table}>
          <MovementsTableToolbarActions
            table={table}
            canCreate={canCreate}
            warehouses={warehouses}
            movementStorageKey={movementStorageKey}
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
          <MovementsTableToolbarActions
            table={table}
            canCreate={canCreate}
            warehouses={warehouses}
            movementStorageKey={movementStorageKey}
          />
          <DataTableSortList table={table} align="end" />
        </DataTableToolbar>
      )}
    </DataTable>
  );
}
