import type { Table } from "@tanstack/react-table";

import { DataTableSelectionActions } from "@/components/data-table/data-table-selection-actions";
import { DeleteLotsDialog } from "@/models/lots/components/delete-lots-dialog";
import { LotsService } from "@/models/lots/mvc/service";

type Lots = Awaited<ReturnType<typeof LotsService.getAll>>;
type Lot = Lots["data"][number];

type Props = {
  table: Table<Lot>;
  canDelete: boolean;
};

export function LotsTableActionBar({ table, canDelete }: Props) {
  const rows = table.getFilteredSelectedRowModel().rows;
  const selectedLots = rows.map((r) => r.original);

  return (
    <DataTableSelectionActions table={table} filename="lotes">
      {canDelete && (
        <DeleteLotsDialog
          lots={selectedLots}
          onSuccess={() => table.toggleAllRowsSelected(false)}
        />
      )}
    </DataTableSelectionActions>
  );
}
