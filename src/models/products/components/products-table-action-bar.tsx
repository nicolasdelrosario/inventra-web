import type { Table } from "@tanstack/react-table";

import { DataTableSelectionActions } from "@/components/data-table/data-table-selection-actions";
import { DeleteProductsDialog } from "@/models/products/components/delete-products-dialog";
import { ProductsService } from "@/models/products/mvc/service";

type Products = Awaited<ReturnType<typeof ProductsService.getAll>>;
type Product = Products["data"][number];

type Props = {
  table: Table<Product>;
  canDelete: boolean;
};

export function ProductsTableActionBar({ table, canDelete }: Props) {
  const rows = table.getFilteredSelectedRowModel().rows;

  const selectedProducts = rows.map((r) => r.original);

  return (
    <DataTableSelectionActions table={table} filename="productos">
      {canDelete && (
        <DeleteProductsDialog
          products={selectedProducts}
          onSuccess={() => table.toggleAllRowsSelected(false)}
        />
      )}
    </DataTableSelectionActions>
  );
}
