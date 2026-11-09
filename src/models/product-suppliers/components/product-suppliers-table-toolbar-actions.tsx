"use client";

import type { Table } from "@tanstack/react-table";

import { TableExportActions } from "@/components/data-table/table-export-actions";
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
    <div className="flex flex-wrap items-center gap-2">
      {selected.length > 0 && (
        <DeleteProductSuppliersDialog
          productSuppliers={selected.map((row) => row.original)}
          onSuccess={() => table.toggleAllRowsSelected(false)}
        />
      )}

      <CreateProductSupplierSheet productId={productId} />

      <TableExportActions table={table} resource="productSuppliers" filename="proveedores-del-producto" scopeId={productId} />
    </div>
  );
}
