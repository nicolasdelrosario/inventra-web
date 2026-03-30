"use client";

import { use, useMemo, useState } from "react";

import { DeleteWarehousesDialog } from "@/app/(protected)/dashboard/almacenes/mis-almacenes/components/delete-warehouses-dialog";
import { UpdateWarehouseSheet } from "@/app/(protected)/dashboard/almacenes/mis-almacenes/components/update-warehouse-sheet";
import { WarehousesTableActionBar } from "@/app/(protected)/dashboard/almacenes/mis-almacenes/components/warehouses-table-action-bar";
import { getWarehousesTableColumns } from "@/app/(protected)/dashboard/almacenes/mis-almacenes/components/warehouses-table-columns";
import { WarehousesTableToolbarActions } from "@/app/(protected)/dashboard/almacenes/mis-almacenes/components/warehouses-table-toolbar-actions";
import { useFeatureFlags } from "@/app/(protected)/dashboard/components/providers/feature-flags-provider";
import { DataTable } from "@/components/data-table/data-table";
import { DataTableAdvancedToolbar } from "@/components/data-table/data-table-advanced-toolbar";
import { DataTableFilterList } from "@/components/data-table/data-table-filter-list";
import { DataTableFilterMenu } from "@/components/data-table/data-table-filter-menu";
import { DataTableSortList } from "@/components/data-table/data-table-sort-list";
import { DataTableToolbar } from "@/components/data-table/data-table-toolbar";
import { useDataTable } from "@/hooks/use-data-table";
import { CompanyService } from "@/models/companies/mvc/service";
import { WarehousesService } from "@/models/warehouses/mvc/service";
import { DataTableRowAction, QueryKeys } from "@/types/data-table";

type Warehouses = Awaited<ReturnType<typeof WarehousesService.getAll>>;
type Members = Awaited<ReturnType<typeof CompanyService.get>>;
type Warehouse = Warehouses["data"][number];

type Props = {
  promises: Promise<[Warehouses, Members]>;
  queryKeys?: Partial<QueryKeys>;
};

export function WarehousesTable({ promises, queryKeys }: Props) {
  const { enableAdvancedFilter, filterFlag } = useFeatureFlags();

  const [{ data, pageCount }, members] = use(promises);

  const [rowAction, setRowAction] =
    useState<DataTableRowAction<Warehouse> | null>(null);

  const columns = useMemo(
    () =>
      getWarehousesTableColumns({
        members,
        setRowAction,
      }),
    [members]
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
      <DataTable
        table={table}
        actionBar={<WarehousesTableActionBar table={table} />}
      >
        {enableAdvancedFilter ? (
          <DataTableAdvancedToolbar table={table}>
            <WarehousesTableToolbarActions table={table} />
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
            <WarehousesTableToolbarActions table={table} />
            <DataTableSortList table={table} align="end" />
          </DataTableToolbar>
        )}
      </DataTable>

      <UpdateWarehouseSheet
        open={rowAction?.variant === "update"}
        onOpenChange={() => setRowAction(null)}
        warehouse={rowAction?.row.original ?? null}
      />

      <DeleteWarehousesDialog
        open={rowAction?.variant === "delete"}
        onOpenChange={() => setRowAction(null)}
        warehouses={rowAction?.row.original ? [rowAction?.row.original] : []}
        showTrigger={false}
        onSuccess={() => rowAction?.row.toggleSelected(false)}
      />
    </>
  );
}
