"use client";

import type { Table } from "@tanstack/react-table";
import { Download } from "lucide-react";

import { Button } from "@/components/ui/button";
import { exportTableToCSV } from "@/lib/export";
import { CreateProductSupplierSheet } from "@/models/product-suppliers/components/create-product-supplier-sheet";
import { DeleteProductSuppliersDialog } from "@/models/product-suppliers/components/delete-product-suppliers-dialog";
import { ProductSuppliersService } from "@/models/product-suppliers/mvc/service";

type ProductSuppliers = Awaited<
  ReturnType<typeof ProductSuppliersService.getByProduct>
>;
type ProductSupplier = ProductSuppliers["data"][number];

type Props = {
  table: Table<ProductSupplier>;
  productId: string;
};

export function ProductSuppliersTableToolbarActions({
  table,
  productId,
}: Props) {
  const selected = table.getFilteredSelectedRowModel().rows;

  return (
    <div className="flex items-center gap-2">
      {selected.length > 0 && (
        <DeleteProductSuppliersDialog
          productSuppliers={selected.map((row) => row.original)}
          onSuccess={() => table.toggleAllRowsSelected(false)}
        />
      )}

      <CreateProductSupplierSheet productId={productId} />

      <Button
        variant="outline"
        size="sm"
        onClick={() =>
          exportTableToCSV(table, {
            filename: "proveedores-del-producto",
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
