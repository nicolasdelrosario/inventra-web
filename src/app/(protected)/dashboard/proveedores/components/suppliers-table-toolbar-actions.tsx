"use client";

import type { Table } from "@tanstack/react-table";
import { Download } from "lucide-react";

import { CreateSupplierSheet } from "@/app/(protected)/dashboard/proveedores/components/create-supplier-sheet";
import { DeleteSuppliersDialog } from "@/app/(protected)/dashboard/proveedores/components/delete-suppliers-dialog";
import { Button } from "@/components/ui/button";
import { exportTableToCSV } from "@/lib/export";
import { SuppliersService } from "@/models/suppliers/mvc/service";

type Suppliers = Awaited<ReturnType<typeof SuppliersService.getAll>>;
type Supplier = Suppliers["data"][number];

type Props = {
  table: Table<Supplier>;
};

export function SuppliersTableToolbarActions({ table }: Props) {
  const selected = table.getFilteredSelectedRowModel().rows;

  return (
    <div className="flex items-center gap-2">
      {selected.length > 0 && (
        <DeleteSuppliersDialog
          suppliers={selected.map((row) => row.original)}
          onSuccess={() => table.toggleAllRowsSelected(false)}
        />
      )}

      <CreateSupplierSheet />

      <Button
        variant="outline"
        size="sm"
        onClick={() =>
          exportTableToCSV(table, {
            filename: "proveedores",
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
