"use client";

import type { Table } from "@tanstack/react-table";

import { TableExportActions } from "@/components/data-table/table-export-actions";
import { CreateProductSheet } from "@/models/products/components/create-product-sheet";
import { ProductsService } from "@/models/products/mvc/service";

type Products = Awaited<ReturnType<typeof ProductsService.getAll>>;
type Product = Products["data"][number];

type Props = {
  table: Table<Product>;
  canCreate: boolean;
};

export function ProductsTableToolbarActions({ table, canCreate }: Props) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {canCreate && <CreateProductSheet />}

      <TableExportActions table={table} resource="products" filename="products" />
    </div>
  );
}
