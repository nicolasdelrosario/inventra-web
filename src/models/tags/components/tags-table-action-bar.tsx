import type { Table } from "@tanstack/react-table";

import { DataTableSelectionActions } from "@/components/data-table/data-table-selection-actions";
import { DeleteTagsDialog } from "@/models/tags/components/delete-tags-dialog";
import { TagsService } from "@/models/tags/mvc/service";

type Tags = Awaited<ReturnType<typeof TagsService.getAll>>;
type Tag = Tags["data"][number];

type Props = {
  table: Table<Tag>;
};

export function TagsTableActionBar({ table }: Props) {
  const rows = table.getFilteredSelectedRowModel().rows;

  const selectedTags = rows.map((r) => r.original);

  return (
    <DataTableSelectionActions table={table} filename="etiquetas">
      <DeleteTagsDialog
        tags={selectedTags}
        onSuccess={() => table.toggleAllRowsSelected(false)}
      />
    </DataTableSelectionActions>
  );
}
