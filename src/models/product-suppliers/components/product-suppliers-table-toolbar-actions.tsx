"use client";

import type { Table } from "@tanstack/react-table";

import IfAllowed from "@/components/common/if-allowed";
import { TableExportActions } from "@/components/data-table/table-export-actions";
import { Permission } from "@/lib/rbac/permissions";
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
        <IfAllowed permission={Permission.UPDATE_PRODUCT}>
          <DeleteProductSuppliersDialog
            productSuppliers={selected.map((row) => row.original)}
            onSuccess={() => table.toggleAllRowsSelected(false)}
          />
        </IfAllowed>
      )}

      <IfAllowed permission={Permission.UPDATE_PRODUCT}>
        <CreateProductSupplierSheet productId={productId} />
      </IfAllowed>

      <TableExportActions table={table} resource="productSuppliers" filename="proveedores-del-producto" scopeId={productId} />
    </div>
  );
}
