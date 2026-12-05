import type { Table } from "@tanstack/react-table";

import IfAllowed from "@/components/common/if-allowed";
import { DataTableSelectionActions } from "@/components/data-table/data-table-selection-actions";
import { Permission } from "@/lib/rbac/permissions";
import { DeleteProductSuppliersDialog } from "@/models/product-suppliers/components/delete-product-suppliers-dialog";
import { ProductSuppliersService } from "@/models/product-suppliers/mvc/service";

type ProductSuppliers = Awaited<
  ReturnType<typeof ProductSuppliersService.getByProduct>
>;
type ProductSupplier = ProductSuppliers["data"][number];

type Props = {
  table: Table<ProductSupplier>;
};

export function ProductSuppliersTableActionBar({ table }: Props) {
  const rows = table.getFilteredSelectedRowModel().rows;

  const selectedProductSuppliers = rows.map((r) => r.original);

  return (
    <DataTableSelectionActions table={table} filename="proveedores-del-producto">
      <IfAllowed permission={Permission.UPDATE_PRODUCT}>
        <DeleteProductSuppliersDialog
          productSuppliers={selectedProductSuppliers}
          onSuccess={() => table.toggleAllRowsSelected(false)}
        />
      </IfAllowed>
    </DataTableSelectionActions>
  );
}
