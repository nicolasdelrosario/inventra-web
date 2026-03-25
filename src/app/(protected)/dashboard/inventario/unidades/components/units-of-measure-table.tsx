"use client";

import { use, useMemo, useState } from "react";

import { useFeatureFlags } from "@/app/(protected)/dashboard/components/providers/feature-flags-provider";
import { DeleteUnitsOfMeasureDialog } from "@/app/(protected)/dashboard/inventario/unidades/components/delete-units-of-measure-dialog";
import { UnitsOfMeasureTableActionBar } from "@/app/(protected)/dashboard/inventario/unidades/components/units-of-measure-table-action-bar";
import { getUnitsOfMeasureTableColumns } from "@/app/(protected)/dashboard/inventario/unidades/components/units-of-measure-table-columns";
import { UnitsOfMeasureTableToolbarActions } from "@/app/(protected)/dashboard/inventario/unidades/components/units-of-measure-table-toolbar-actions";
import { UpdateUnitOfMeasureSheet } from "@/app/(protected)/dashboard/inventario/unidades/components/update-unit-of-measure-sheet";
import { DataTable } from "@/components/data-table/data-table";
import { DataTableAdvancedToolbar } from "@/components/data-table/data-table-advanced-toolbar";
import { DataTableFilterList } from "@/components/data-table/data-table-filter-list";
import { DataTableFilterMenu } from "@/components/data-table/data-table-filter-menu";
import { DataTableSortList } from "@/components/data-table/data-table-sort-list";
import { DataTableToolbar } from "@/components/data-table/data-table-toolbar";
import { useDataTable } from "@/hooks/use-data-table";
import { UnitsOfMeasureService } from "@/models/units-of-measure/mvc/service";
import { DataTableRowAction, QueryKeys } from "@/types/data-table";

type UnitsOfMeasure = Awaited<ReturnType<typeof UnitsOfMeasureService.getAll>>;
type UnitOfMeasure = UnitsOfMeasure["data"][number];

type Props = {
  promises: Promise<[UnitsOfMeasure]>;
  queryKeys?: Partial<QueryKeys>;
};

export function UnitsOfMeasureTable({ promises, queryKeys }: Props) {
  const { enableAdvancedFilter, filterFlag } = useFeatureFlags();

  const [{ data, pageCount }] = use(promises);

  const [rowAction, setRowAction] =
    useState<DataTableRowAction<UnitOfMeasure> | null>(null);

  const columns = useMemo(
    () =>
      getUnitsOfMeasureTableColumns({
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
        table={table}
        actionBar={<UnitsOfMeasureTableActionBar table={table} />}
      >
        {enableAdvancedFilter ? (
          <DataTableAdvancedToolbar table={table}>
            <UnitsOfMeasureTableToolbarActions table={table} />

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
            <UnitsOfMeasureTableToolbarActions table={table} />
            <DataTableSortList table={table} align="end" />
          </DataTableToolbar>
        )}
      </DataTable>

      <UpdateUnitOfMeasureSheet
        open={rowAction?.variant === "update"}
        onOpenChange={() => setRowAction(null)}
        unitOfMeasure={rowAction?.row.original ?? null}
      />

      <DeleteUnitsOfMeasureDialog
        open={rowAction?.variant === "delete"}
        onOpenChange={() => setRowAction(null)}
        unitsOfMeasure={rowAction?.row.original ? [rowAction.row.original] : []}
        showTrigger={false}
        onSuccess={() => rowAction?.row.toggleSelected(false)}
      />
    </>
  );
}
