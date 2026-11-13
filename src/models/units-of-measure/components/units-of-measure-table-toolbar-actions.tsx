"use client";

import type { Table } from "@tanstack/react-table";

import IfAllowed from "@/components/common/if-allowed";
import { TableExportActions } from "@/components/data-table/table-export-actions";
import { Permission } from "@/lib/rbac/permissions";
import { CreateUnitOfMeasureSheet } from "@/models/units-of-measure/components/create-unit-of-measure-sheet";
import { DeleteUnitsOfMeasureDialog } from "@/models/units-of-measure/components/delete-units-of-measure-dialog";
import { UnitsOfMeasureService } from "@/models/units-of-measure/mvc/service";

type UnitsOfMeasure = Awaited<ReturnType<typeof UnitsOfMeasureService.getAll>>;
type UnitOfMeasure = UnitsOfMeasure["data"][number];

type Props = {
  table: Table<UnitOfMeasure>;
};

export function UnitsOfMeasureTableToolbarActions({ table }: Props) {
  const selected = table.getFilteredSelectedRowModel().rows;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <IfAllowed permission={Permission.DELETE_UNIT}>
        {selected.length > 0 && (
          <DeleteUnitsOfMeasureDialog
            unitsOfMeasure={selected.map((row) => row.original)}
            onSuccess={() => table.toggleAllRowsSelected(false)}
          />
        )}
      </IfAllowed>

      <IfAllowed permission={Permission.CREATE_UNIT}>
        <CreateUnitOfMeasureSheet />
      </IfAllowed>

      <TableExportActions
        table={table}
        resource="units"
        filename="units-of-measure"
      />
    </div>
  );
}
