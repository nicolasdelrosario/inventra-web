"use client";

import type { Table } from "@tanstack/react-table";
import { Download } from "lucide-react";

import { Button } from "@/components/ui/button";
import { exportTableToCSV } from "@/lib/export";
import { CreateLotSheet } from "@/models/lots/components/create-lot-sheet";
import { DeleteLotsDialog } from "@/models/lots/components/delete-lots-dialog";
import { LotsService } from "@/models/lots/mvc/service";

type Lots = Awaited<ReturnType<typeof LotsService.getAll>>;
type Lot = Lots["data"][number];

type Props = {
  table: Table<Lot>;
};

export function LotsTableToolbarActions({ table }: Props) {
  const selected = table.getFilteredSelectedRowModel().rows;

  return (
    <div className="flex items-center gap-2">
      {selected.length > 0 && (
        <DeleteLotsDialog
          lots={selected.map((r) => r.original)}
          onSuccess={() => table.toggleAllRowsSelected(false)}
        />
      )}

      <CreateLotSheet />

      <Button
        variant="outline"
        size="sm"
        onClick={() =>
          exportTableToCSV(table, {
            filename: "lotes",
            excludeColumns: ["select", "actions"],
          })
        }
      >
        <Download className="size-4" />
        Exportar
      </Button>
    </div>
  );
}
