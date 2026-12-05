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
import { DeleteUnitsOfMeasureDialog } from "@/models/units-of-measure/components/delete-units-of-measure-dialog";
import { UnitsOfMeasureTableActionBar } from "@/models/units-of-measure/components/units-of-measure-table-action-bar";
import { getUnitsOfMeasureTableColumns } from "@/models/units-of-measure/components/units-of-measure-table-columns";
import { UnitsOfMeasureTableToolbarActions } from "@/models/units-of-measure/components/units-of-measure-table-toolbar-actions";
import { UpdateUnitOfMeasureSheet } from "@/models/units-of-measure/components/update-unit-of-measure-sheet";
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
  const unitToEdit = rowAction?.variant === "update" ? rowAction.row.original : null;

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
        label="Unidades de medida"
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

      <IfAllowed permission={Permission.UPDATE_UNIT}>
        <UpdateUnitOfMeasureSheet
          key={unitToEdit?.id}
          open={Boolean(unitToEdit)}
          onOpenChange={(open) => {
            if (!open) setRowAction(null);
          }}
          unitOfMeasure={unitToEdit}
        />
      </IfAllowed>

      <IfAllowed permission={Permission.DELETE_UNIT}>
        <DeleteUnitsOfMeasureDialog
          open={rowAction?.variant === "delete"}
          onOpenChange={() => setRowAction(null)}
          unitsOfMeasure={
            rowAction?.row.original ? [rowAction.row.original] : []
          }
          showTrigger={false}
          onSuccess={() => rowAction?.row.toggleSelected(false)}
        />
      </IfAllowed>
    </>
  );
}
