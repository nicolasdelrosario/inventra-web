"use client";

import type { Table } from "@tanstack/react-table";
import { Download } from "lucide-react";

import { CreateProductSheet } from "@/app/(protected)/dashboard/inventario/productos/components/create-product-sheet";
import { DeleteProductsDialog } from "@/app/(protected)/dashboard/inventario/productos/components/delete-products-dialog";
import { Button } from "@/components/ui/button";
import { exportTableToCSV } from "@/lib/export";
import { ProductsService } from "@/models/products/mvc/service";

type Products = Awaited<ReturnType<typeof ProductsService.getAll>>;
type Product = Products["data"][number];

type Props = {
  table: Table<Product>;
};

export function ProductsTableToolbarActions({ table }: Props) {
  const selected = table.getFilteredSelectedRowModel().rows;

  return (
    <div className="flex items-center gap-2">
      {selected.length > 0 && (
        <DeleteProductsDialog
          products={selected.map((row) => row.original)}
          onSuccess={() => table.toggleAllRowsSelected(false)}
        />
      )}

      <CreateProductSheet />

      <Button
        variant="outline"
        size="sm"
        onClick={() =>
          exportTableToCSV(table, {
            filename: "categories",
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
