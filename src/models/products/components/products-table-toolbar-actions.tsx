"use client";

import type { Table } from "@tanstack/react-table";

import { TableExportActions } from "@/components/data-table/table-export-actions";
import { CreateProductSheet } from "@/models/products/components/create-product-sheet";
import { DeleteProductsDialog } from "@/models/products/components/delete-products-dialog";
import { ProductsService } from "@/models/products/mvc/service";

type Products = Awaited<ReturnType<typeof ProductsService.getAll>>;
type Product = Products["data"][number];

type Props = {
  table: Table<Product>;
  canCreate: boolean;
  canDelete: boolean;
};

export function ProductsTableToolbarActions({ table, canCreate, canDelete }: Props) {
  const selected = table.getFilteredSelectedRowModel().rows;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {canDelete && selected.length > 0 && (
        <DeleteProductsDialog
          products={selected.map((row) => row.original)}
          onSuccess={() => table.toggleAllRowsSelected(false)}
        />
      )}

      {canCreate && <CreateProductSheet />}

      <TableExportActions table={table} resource="products" filename="products" />
    </div>
  );
}
