import type { Table } from "@tanstack/react-table";

import IfAllowed from "@/components/common/if-allowed";
import { DataTableSelectionActions } from "@/components/data-table/data-table-selection-actions";
import { Permission } from "@/lib/rbac/permissions";
import { DeleteProductOptionsDialog } from "@/models/product-options/components/delete-product-options-dialog";
import { ProductOptionsService } from "@/models/product-options/mvc/service";

type ProductOptions = Awaited<
  ReturnType<typeof ProductOptionsService.getByProduct>
>;
type ProductOption = ProductOptions["data"][number];

type Props = {
  table: Table<ProductOption>;
};

export function ProductOptionsTableActionBar({ table }: Props) {
  const rows = table.getFilteredSelectedRowModel().rows;

  const selectedProductOptions = rows.map((r) => r.original);

  return (
    <DataTableSelectionActions table={table} filename="opciones-del-producto">
      <IfAllowed permission={Permission.DELETE_VARIANT}>
        <DeleteProductOptionsDialog
          productOptions={selectedProductOptions}
          onSuccess={() => table.toggleAllRowsSelected(false)}
        />
      </IfAllowed>
    </DataTableSelectionActions>
  );
}
