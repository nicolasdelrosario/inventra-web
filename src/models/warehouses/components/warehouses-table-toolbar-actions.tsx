"use client";

import type { Table } from "@tanstack/react-table";

import { TableExportActions } from "@/components/data-table/table-export-actions";
import { CreateWarehouseSheet } from "@/models/warehouses/components/create-warehouse-sheet";
import { DeleteWarehousesDialog } from "@/models/warehouses/components/delete-warehouses-dialog";
import { WarehousesService } from "@/models/warehouses/mvc/service";

type Warehouses = Awaited<ReturnType<typeof WarehousesService.getAll>>;
type Warehouse = Warehouses["data"][number];

type Props = {
  table: Table<Warehouse>;
};

export function WarehousesTableToolbarActions({ table }: Props) {
  const selected = table.getFilteredSelectedRowModel().rows;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {selected.length > 0 && (
        <DeleteWarehousesDialog
          warehouses={selected.map((row) => row.original)}
          onSuccess={() => table.toggleAllRowsSelected(false)}
        />
      )}

      <CreateWarehouseSheet />

      <TableExportActions table={table} resource="warehouses" filename="warehouses" />
    </div>
  );
}
