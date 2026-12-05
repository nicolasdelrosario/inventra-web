import type { Table } from "@tanstack/react-table";

import IfAllowed from "@/components/common/if-allowed";
import { DataTableSelectionActions } from "@/components/data-table/data-table-selection-actions";
import { Permission } from "@/lib/rbac/permissions";
import { DeleteSuppliersDialog } from "@/models/suppliers/components/delete-suppliers-dialog";
import { SuppliersService } from "@/models/suppliers/mvc/service";

type Suppliers = Awaited<ReturnType<typeof SuppliersService.getAll>>;
type Supplier = Suppliers["data"][number];

type Props = {
  table: Table<Supplier>;
};

export function SuppliersTableActionBar({ table }: Props) {
  const rows = table.getFilteredSelectedRowModel().rows;

  const selectedSuppliers = rows.map((r) => r.original);

  return (
    <DataTableSelectionActions table={table} filename="proveedores">
      <IfAllowed permission={Permission.DELETE_SUPPLIER}>
        <DeleteSuppliersDialog
          suppliers={selectedSuppliers}
          onSuccess={() => table.toggleAllRowsSelected(false)}
        />
      </IfAllowed>
    </DataTableSelectionActions>
  );
}
