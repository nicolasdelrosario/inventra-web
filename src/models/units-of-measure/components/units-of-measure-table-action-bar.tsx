import type { Table } from "@tanstack/react-table";

import IfAllowed from "@/components/common/if-allowed";
import { DataTableSelectionActions } from "@/components/data-table/data-table-selection-actions";
import { Permission } from "@/lib/rbac/permissions";
import { DeleteUnitsOfMeasureDialog } from "@/models/units-of-measure/components/delete-units-of-measure-dialog";
import { UnitsOfMeasureService } from "@/models/units-of-measure/mvc/service";

type UnitsOfMeasure = Awaited<ReturnType<typeof UnitsOfMeasureService.getAll>>;
type UnitOfMeasure = UnitsOfMeasure["data"][number];

type Props = {
  table: Table<UnitOfMeasure>;
};

export function UnitsOfMeasureTableActionBar({ table }: Props) {
  const rows = table.getFilteredSelectedRowModel().rows;

  const selectedUnitsOfMeasure = rows.map((r) => r.original);

  return (
    <DataTableSelectionActions table={table} filename="unidades-de-medida">
      <IfAllowed permission={Permission.DELETE_UNIT}>
        <DeleteUnitsOfMeasureDialog
          unitsOfMeasure={selectedUnitsOfMeasure}
          onSuccess={() => table.toggleAllRowsSelected(false)}
        />
      </IfAllowed>
    </DataTableSelectionActions>
  );
}
