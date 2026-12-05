"use client";

import { use, useMemo, useState } from "react";

import { useFeatureFlags } from "@/app/(protected)/dashboard/components/providers/feature-flags-provider";
import IfAllowed from "@/components/common/if-allowed";
import { DataTable } from "@/components/data-table/data-table";
import { DataTableAdvancedToolbar } from "@/components/data-table/data-table-advanced-toolbar";
import { DataTableFilterList } from "@/components/data-table/data-table-filter-list";
import { DataTableFilterMenu } from "@/components/data-table/data-table-filter-menu";
import { DataTableSortList } from "@/components/data-table/data-table-sort-list";
import { DataTableToolbar } from "@/components/data-table/data-table-toolbar";
import { useDataTable } from "@/hooks/use-data-table";
import { Permission } from "@/lib/rbac/permissions";
import { DeleteWarehousesDialog } from "@/models/warehouses/components/delete-warehouses-dialog";
import { UpdateWarehouseSheet } from "@/models/warehouses/components/update-warehouse-sheet";
import type { WarehouseMembers } from "@/models/warehouses/components/warehouse-form";
import { WarehousesTableActionBar } from "@/models/warehouses/components/warehouses-table-action-bar";
import { getWarehousesTableColumns } from "@/models/warehouses/components/warehouses-table-columns";
import { WarehousesTableToolbarActions } from "@/models/warehouses/components/warehouses-table-toolbar-actions";
import { WarehousesService } from "@/models/warehouses/mvc/service";
import { DataTableRowAction, QueryKeys } from "@/types/data-table";

type Warehouses = Awaited<ReturnType<typeof WarehousesService.getAll>>;
type Warehouse = Warehouses["data"][number];

type Props = {
  promises: Promise<[Warehouses, WarehouseMembers]>;
  queryKeys?: Partial<QueryKeys>;
};

export function WarehousesTable({ promises, queryKeys }: Props) {
  const { enableAdvancedFilter, filterFlag } = useFeatureFlags();

  const [{ data, pageCount }, members] = use(promises);

  const [rowAction, setRowAction] =
    useState<DataTableRowAction<Warehouse> | null>(null);
  const warehouseToEdit = rowAction?.variant === "update" ? rowAction.row.original : null;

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
        label="Almacenes"
        table={table}
        actionBar={<WarehousesTableActionBar table={table} />}
      >
        {enableAdvancedFilter ? (
          <DataTableAdvancedToolbar table={table}>
            <WarehousesTableToolbarActions table={table} members={members} />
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
            <WarehousesTableToolbarActions table={table} members={members} />
            <DataTableSortList table={table} align="end" />
          </DataTableToolbar>
        )}
      </DataTable>

      <IfAllowed permission={Permission.UPDATE_WAREHOUSE}>
        <UpdateWarehouseSheet
          key={warehouseToEdit?.id}
          open={Boolean(warehouseToEdit)}
          onOpenChange={(open) => {
            if (!open) setRowAction(null);
          }}
          warehouse={warehouseToEdit}
          members={members}
        />
      </IfAllowed>

      <IfAllowed permission={Permission.DELETE_WAREHOUSE}>
        <DeleteWarehousesDialog
          open={rowAction?.variant === "delete"}
          onOpenChange={() => setRowAction(null)}
          warehouses={rowAction?.row.original ? [rowAction?.row.original] : []}
          showTrigger={false}
          onSuccess={() => rowAction?.row.toggleSelected(false)}
        />
      </IfAllowed>
    </>
  );
}
