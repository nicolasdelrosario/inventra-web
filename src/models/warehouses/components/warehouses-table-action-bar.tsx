import type { Table } from "@tanstack/react-table";

import IfAllowed from "@/components/common/if-allowed";
import { DataTableSelectionActions } from "@/components/data-table/data-table-selection-actions";
import { Permission } from "@/lib/rbac/permissions";
import { DeleteWarehousesDialog } from "@/models/warehouses/components/delete-warehouses-dialog";
import { WarehousesService } from "@/models/warehouses/mvc/service";

type Warehouses = Awaited<ReturnType<typeof WarehousesService.getAll>>;
type Product = Warehouses["data"][number];

type Props = {
  table: Table<Product>;
};

export function WarehousesTableActionBar({ table }: Props) {
  const rows = table.getFilteredSelectedRowModel().rows;

  const selectedWarehouses = rows.map((r) => r.original);

  return (
    <DataTableSelectionActions table={table} filename="almacenes">
      <IfAllowed permission={Permission.DELETE_WAREHOUSE}>
        <DeleteWarehousesDialog
          warehouses={selectedWarehouses}
          onSuccess={() => table.toggleAllRowsSelected(false)}
        />
      </IfAllowed>
    </DataTableSelectionActions>
  );
}
