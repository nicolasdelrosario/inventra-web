import type { Table } from "@tanstack/react-table";

import IfAllowed from "@/components/common/if-allowed";
import { DataTableSelectionActions } from "@/components/data-table/data-table-selection-actions";
import { Permission } from "@/lib/rbac/permissions";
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
      <IfAllowed permission={Permission.MANAGE_TAGS}>
        <DeleteTagsDialog
          tags={selectedTags}
          onSuccess={() => table.toggleAllRowsSelected(false)}
        />
      </IfAllowed>
    </DataTableSelectionActions>
  );
}
