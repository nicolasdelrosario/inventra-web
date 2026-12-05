import type { Table } from "@tanstack/react-table";

import IfAllowed from "@/components/common/if-allowed";
import { DataTableSelectionActions } from "@/components/data-table/data-table-selection-actions";
import { Permission } from "@/lib/rbac/permissions";
import { DeleteCategoriesDialog } from "@/models/categories/components/delete-categories-dialog";
import { CategoriesService } from "@/models/categories/mvc/service";

type Categories = Awaited<ReturnType<typeof CategoriesService.getAll>>;
type Category = Categories["data"][number];

type Props = {
  table: Table<Category>;
};

export function CategoriesTableActionBar({ table }: Props) {
  const rows = table.getFilteredSelectedRowModel().rows;

  const selectedCategories = rows.map((r) => r.original);

  return (
    <DataTableSelectionActions table={table} filename="categorias">
      <IfAllowed permission={Permission.DELETE_CATEGORY}>
        <DeleteCategoriesDialog
          categories={selectedCategories}
          onSuccess={() => table.toggleAllRowsSelected(false)}
        />
      </IfAllowed>
    </DataTableSelectionActions>
  );
}
