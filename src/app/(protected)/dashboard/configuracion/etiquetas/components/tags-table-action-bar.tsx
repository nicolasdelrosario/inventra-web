import { Table } from "@tanstack/react-table";
import { Download, X } from "lucide-react";
import { useCallback } from "react";

import { DeleteTagsDialog } from "@/app/(protected)/dashboard/configuracion/etiquetas/components/delete-tags-dialog";
import {
  ActionBar,
  ActionBarClose,
  ActionBarGroup,
  ActionBarItem,
  ActionBarSelection,
  ActionBarSeparator,
} from "@/components/ui/action-bar";
import { exportTableToCSV } from "@/lib/export";
import { TagsService } from "@/models/tags/mvc/service";

type Tags = Awaited<ReturnType<typeof TagsService.getAll>>;
type Tag = Tags["data"][number];

type Props = {
  table: Table<Tag>;
};

export function TagsTableActionBar({ table }: Props) {
  const rows = table.getFilteredSelectedRowModel().rows;

  const selectedTags = rows.map((r) => r.original);

  const onOpenChange = useCallback(
    (open: boolean) => {
      if (!open) table.toggleAllRowsSelected(false);
    },
    [table]
  );

  const onExport = useCallback(() => {
    exportTableToCSV(table, {
      filename: "etiquetas",
      excludeColumns: ["select", "actions"],
      onlySelected: true,
    });
  }, [table]);

  return (
    <ActionBar open={rows.length > 0} onOpenChange={onOpenChange}>
      <ActionBarSelection>
        <span className="font-medium">{rows.length}</span>
        <span>{rows.length === 1 ? "seleccionado" : "seleccionados"}</span>

        <ActionBarSeparator />

        <ActionBarClose>
          <X />
        </ActionBarClose>
      </ActionBarSelection>

      <ActionBarSeparator />

      <ActionBarGroup>
        <ActionBarItem onClick={onExport}>
          <Download />
          Exportar
        </ActionBarItem>

        {rows.length > 0 && (
          <DeleteTagsDialog
            tags={selectedTags}
            onSuccess={() => {
              table.toggleAllRowsSelected(false);
            }}
          />
        )}
      </ActionBarGroup>
    </ActionBar>
  );
}
