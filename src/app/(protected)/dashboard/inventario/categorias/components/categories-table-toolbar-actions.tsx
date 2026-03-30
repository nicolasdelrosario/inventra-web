"use client";

import type { Table } from "@tanstack/react-table";
import { Download } from "lucide-react";

import { CreateCategorySheet } from "@/app/(protected)/dashboard/inventario/categorias/components/create-category-sheet";
import { DeleteCategoriesDialog } from "@/app/(protected)/dashboard/inventario/categorias/components/delete-categories-dialog";
import { Button } from "@/components/ui/button";
import { exportTableToCSV } from "@/lib/export";
import { CategoriesService } from "@/models/categories/mvc/service";

type Categories = Awaited<ReturnType<typeof CategoriesService.getAll>>;
type Category = Categories["data"][number];

type Props = {
  table: Table<Category>;
};

export function CategoriesTableToolbarActions({ table }: Props) {
  const selected = table.getFilteredSelectedRowModel().rows;

  return (
    <div className="flex items-center gap-2">
      {selected.length > 0 && (
        <DeleteCategoriesDialog
          categories={selected.map((row) => row.original)}
          onSuccess={() => table.toggleAllRowsSelected(false)}
        />
      )}

      <CreateCategorySheet />

      <Button
        variant="outline"
        size="sm"
        onClick={() =>
          exportTableToCSV(table, {
            filename: "categorias",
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
