"use client";

import { use, useMemo, useState } from "react";

import { useFeatureFlags } from "@/app/(protected)/dashboard/components/providers/feature-flags-provider";
import { DataTable } from "@/components/data-table/data-table";
import { DataTableAdvancedToolbar } from "@/components/data-table/data-table-advanced-toolbar";
import { DataTableFilterList } from "@/components/data-table/data-table-filter-list";
import { DataTableFilterMenu } from "@/components/data-table/data-table-filter-menu";
import { DataTableSortList } from "@/components/data-table/data-table-sort-list";
import { DataTableToolbar } from "@/components/data-table/data-table-toolbar";
import { useDataTable } from "@/hooks/use-data-table";
import type { LotPosition } from "@/models/lots/components/create-lot-sheet";
import { DeleteLotsDialog } from "@/models/lots/components/delete-lots-dialog";
import { LotsTableActionBar } from "@/models/lots/components/lots-table-action-bar";
import { getLotsTableColumns } from "@/models/lots/components/lots-table-columns";
import { LotsTableToolbarActions } from "@/models/lots/components/lots-table-toolbar-actions";
import { UpdateLotSheet } from "@/models/lots/components/update-lot-sheet";
import { LotsService } from "@/models/lots/mvc/service";
import type { ProductsService } from "@/models/products/mvc/service";
import type { WarehousesService } from "@/models/warehouses/mvc/service";
import { DataTableRowAction, QueryKeys } from "@/types/data-table";

type Lots = Awaited<ReturnType<typeof LotsService.getAll>>;
type Products = Awaited<ReturnType<typeof ProductsService.getFilterOptions>>;
type Warehouses = Awaited<ReturnType<typeof WarehousesService.getFilterOptions>>;
type Lot = Lots["data"][number];

type Props = {
  promises: Promise<[Lots, Products, Warehouses]>;
  canCreate: boolean;
  createPosition?: LotPosition;
  canReadKardex: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  queryKeys?: Partial<QueryKeys>;
};

export function LotsTable({
  promises,
  canCreate,
  createPosition,
  canReadKardex,
  canUpdate,
  canDelete,
  queryKeys,
}: Props) {
  const { enableAdvancedFilter, filterFlag } = useFeatureFlags();

  const [{ data, pageCount }, products, warehouses] = use(promises);

  const [rowAction, setRowAction] = useState<DataTableRowAction<Lot> | null>(
    null
  );

  const columns = useMemo(
    () =>
      getLotsTableColumns({
        products: products ?? [],
        warehouses: warehouses ?? [],
        canReadKardex,
        canUpdate,
        canDelete,
        setRowAction,
      }),
    [canDelete, canReadKardex, canUpdate, products, warehouses]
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
        label="Lotes"
        table={table}
        actionBar={<LotsTableActionBar table={table} canDelete={canDelete} />}
      >
        {enableAdvancedFilter ? (
          <DataTableAdvancedToolbar table={table}>
            <LotsTableToolbarActions
              table={table}
              canCreate={canCreate}
              createPosition={createPosition}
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
            <LotsTableToolbarActions
              table={table}
              canCreate={canCreate}
              createPosition={createPosition}
            />
            <DataTableSortList table={table} align="end" />
          </DataTableToolbar>
        )}
      </DataTable>

      {canUpdate && (
        <UpdateLotSheet
          open={rowAction?.variant === "update"}
          onOpenChange={() => setRowAction(null)}
          lot={rowAction?.row.original ?? null}
        />
      )}
      {canDelete && (
        <DeleteLotsDialog
          open={rowAction?.variant === "delete"}
          onOpenChange={() => setRowAction(null)}
          lots={rowAction?.row.original ? [rowAction.row.original] : []}
          showTrigger={false}
          onSuccess={() => rowAction?.row.toggleSelected(false)}
        />
      )}
    </>
  );
}
