import { Table } from "@tanstack/react-table";
import { Download, X } from "lucide-react";
import { useCallback } from "react";

import IfAllowed from "@/components/common/if-allowed";
import {
  ActionBar,
  ActionBarClose,
  ActionBarGroup,
  ActionBarItem,
  ActionBarSelection,
  ActionBarSeparator,
} from "@/components/ui/action-bar";
import { exportTableToCSV } from "@/lib/export";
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

  const onOpenChange = useCallback(
    (open: boolean) => {
      if (!open) table.toggleAllRowsSelected(false);
    },
    [table]
  );

  const onExport = useCallback(() => {
    exportTableToCSV(table, {
      filename: "categorias",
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
          Exportar selección visible
        </ActionBarItem>

        <IfAllowed permission={Permission.DELETE_CATEGORY}>
          {rows.length > 0 && (
            <DeleteCategoriesDialog
              categories={selectedCategories}
              onSuccess={() => {
                table.toggleAllRowsSelected(false);
              }}
            />
          )}
        </IfAllowed>
      </ActionBarGroup>
    </ActionBar>
  );
}
