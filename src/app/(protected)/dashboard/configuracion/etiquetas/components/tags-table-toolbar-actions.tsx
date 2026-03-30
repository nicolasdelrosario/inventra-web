"use client";

import type { Table } from "@tanstack/react-table";
import { Download } from "lucide-react";

import { CreateTagSheet } from "@/app/(protected)/dashboard/configuracion/etiquetas/components/create-tag-sheet";
import { DeleteTagsDialog } from "@/app/(protected)/dashboard/configuracion/etiquetas/components/delete-tags-dialog";
import { Button } from "@/components/ui/button";
import { exportTableToCSV } from "@/lib/export";
import { TagsService } from "@/models/tags/mvc/service";

type Tags = Awaited<ReturnType<typeof TagsService.getAll>>;
type Tag = Tags["data"][number];

type Props = {
  table: Table<Tag>;
};

export function TagsTableToolbarActions({ table }: Props) {
  const selected = table.getFilteredSelectedRowModel().rows;

  return (
    <div className="flex items-center gap-2">
      {selected.length > 0 && (
        <DeleteTagsDialog
          tags={selected.map((row) => row.original)}
          onSuccess={() => table.toggleAllRowsSelected(false)}
        />
      )}

      <CreateTagSheet />

      <Button
        variant="outline"
        size="sm"
        onClick={() =>
          exportTableToCSV(table, {
            filename: "etiquetas",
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
