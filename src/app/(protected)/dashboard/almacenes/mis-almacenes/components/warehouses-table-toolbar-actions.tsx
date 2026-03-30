"use client";

import type { Table } from "@tanstack/react-table";
import { Download } from "lucide-react";

import { CreateWarehouseSheet } from "@/app/(protected)/dashboard/almacenes/mis-almacenes/components/create-warehouse-sheet";
import { DeleteWarehousesDialog } from "@/app/(protected)/dashboard/almacenes/mis-almacenes/components/delete-warehouses-dialog";
import { Button } from "@/components/ui/button";
import { exportTableToCSV } from "@/lib/export";
import { WarehousesService } from "@/models/warehouses/mvc/service";

type Warehouses = Awaited<ReturnType<typeof WarehousesService.getAll>>;
type Warehouse = Warehouses["data"][number];

type Props = {
  table: Table<Warehouse>;
};

export function WarehousesTableToolbarActions({ table }: Props) {
  const selected = table.getFilteredSelectedRowModel().rows;

  return (
    <div className="flex items-center gap-2">
      {selected.length > 0 && (
        <DeleteWarehousesDialog
          warehouses={selected.map((row) => row.original)}
          onSuccess={() => table.toggleAllRowsSelected(false)}
        />
      )}

      <CreateWarehouseSheet />

      <Button
        variant="outline"
        size="sm"
        onClick={() =>
          exportTableToCSV(table, {
            filename: "almacenes",
            excludeColumns: ["select", "actions"],
          })
        }
      >
        <Download className="size-4" />
        Exportar
      </Button>
    </div>
  );
}
