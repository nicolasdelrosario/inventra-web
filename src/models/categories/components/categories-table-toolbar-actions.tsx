"use client";

import type { Table } from "@tanstack/react-table";

import IfAllowed from "@/components/common/if-allowed";
import { TableExportActions } from "@/components/data-table/table-export-actions";
import { Permission } from "@/lib/rbac/permissions";
import { CreateCategorySheet } from "@/models/categories/components/create-category-sheet";
import { DeleteCategoriesDialog } from "@/models/categories/components/delete-categories-dialog";
import { CategoriesService } from "@/models/categories/mvc/service";

type Categories = Awaited<ReturnType<typeof CategoriesService.getAll>>;
type Category = Categories["data"][number];

type Props = {
  table: Table<Category>;
};

export function CategoriesTableToolbarActions({ table }: Props) {
  const selected = table.getFilteredSelectedRowModel().rows;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <IfAllowed permission={Permission.DELETE_CATEGORY}>
        {selected.length > 0 && (
          <DeleteCategoriesDialog
            categories={selected.map((row) => row.original)}
            onSuccess={() => table.toggleAllRowsSelected(false)}
          />
        )}
      </IfAllowed>

      <IfAllowed permission={Permission.CREATE_CATEGORY}>
        <CreateCategorySheet />
      </IfAllowed>

      <TableExportActions
        table={table}
        resource="categories"
        filename="categories"
      />
    </div>
  );
}
