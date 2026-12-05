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
import { DeleteSuppliersDialog } from "@/models/suppliers/components/delete-suppliers-dialog";
import { SuppliersTableActionBar } from "@/models/suppliers/components/suppliers-table-action-bar";
import { getSuppliersTableColumns } from "@/models/suppliers/components/suppliers-table-columns";
import { SuppliersTableToolbarActions } from "@/models/suppliers/components/suppliers-table-toolbar-actions";
import { UpdateSupplierSheet } from "@/models/suppliers/components/update-supplier-sheet";
import { SuppliersService } from "@/models/suppliers/mvc/service";
import { DataTableRowAction, QueryKeys } from "@/types/data-table";

type Suppliers = Awaited<ReturnType<typeof SuppliersService.getAll>>;
type Supplier = Suppliers["data"][number];

type Props = {
  promises: Promise<[Suppliers]>;
  queryKeys?: Partial<QueryKeys>;
};

export function SuppliersTable({ promises, queryKeys }: Props) {
  const { enableAdvancedFilter, filterFlag } = useFeatureFlags();

  const [{ data, pageCount }] = use(promises);

  const [rowAction, setRowAction] =
    useState<DataTableRowAction<Supplier> | null>(null);
  const supplierToEdit = rowAction?.variant === "update" ? rowAction.row.original : null;

  const columns = useMemo(
    () =>
      getSuppliersTableColumns({
        setRowAction,
      }),
    []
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
        label="Proveedores"
        table={table}
        actionBar={<SuppliersTableActionBar table={table} />}
      >
        {enableAdvancedFilter ? (
          <DataTableAdvancedToolbar table={table}>
            <SuppliersTableToolbarActions table={table} />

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
            <SuppliersTableToolbarActions table={table} />
            <DataTableSortList table={table} align="end" />
          </DataTableToolbar>
        )}
      </DataTable>

      <IfAllowed permission={Permission.UPDATE_SUPPLIER}>
        <UpdateSupplierSheet
          key={supplierToEdit?.id}
          open={Boolean(supplierToEdit)}
          onOpenChange={(open) => {
            if (!open) setRowAction(null);
          }}
          supplier={supplierToEdit}
        />
      </IfAllowed>

      <IfAllowed permission={Permission.DELETE_SUPPLIER}>
        <DeleteSuppliersDialog
          open={rowAction?.variant === "delete"}
          onOpenChange={() => setRowAction(null)}
          suppliers={rowAction?.row.original ? [rowAction.row.original] : []}
          showTrigger={false}
          onSuccess={() => rowAction?.row.toggleSelected(false)}
        />
      </IfAllowed>
    </>
  );
}
