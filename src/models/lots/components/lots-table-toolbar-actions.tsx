"use client";

import type { Table } from "@tanstack/react-table";

import { TableExportActions } from "@/components/data-table/table-export-actions";
import { CreateLotSheet } from "@/models/lots/components/create-lot-sheet";
import { DeleteLotsDialog } from "@/models/lots/components/delete-lots-dialog";
import { LotsService } from "@/models/lots/mvc/service";

type Lots = Awaited<ReturnType<typeof LotsService.getAll>>;
type Lot = Lots["data"][number];

type Props = {
  table: Table<Lot>;
  canCreate: boolean;
  canDelete: boolean;
};

export function LotsTableToolbarActions({
  table,
  canCreate,
  canDelete,
}: Props) {
  const selected = table.getFilteredSelectedRowModel().rows;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {canDelete && selected.length > 0 && (
        <DeleteLotsDialog
          lots={selected.map((r) => r.original)}
          onSuccess={() => table.toggleAllRowsSelected(false)}
        />
      )}

      {canCreate && <CreateLotSheet />}

      <TableExportActions table={table} resource="lots" filename="lots" />
    </div>
  );
}
