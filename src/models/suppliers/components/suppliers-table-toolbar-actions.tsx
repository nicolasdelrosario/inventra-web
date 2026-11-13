"use client";

import type { Table } from "@tanstack/react-table";

import IfAllowed from "@/components/common/if-allowed";
import { TableExportActions } from "@/components/data-table/table-export-actions";
import { Permission } from "@/lib/rbac/permissions";
import { CreateSupplierSheet } from "@/models/suppliers/components/create-supplier-sheet";
import { DeleteSuppliersDialog } from "@/models/suppliers/components/delete-suppliers-dialog";
import { SuppliersService } from "@/models/suppliers/mvc/service";

type Suppliers = Awaited<ReturnType<typeof SuppliersService.getAll>>;
type Supplier = Suppliers["data"][number];

type Props = {
  table: Table<Supplier>;
};

export function SuppliersTableToolbarActions({ table }: Props) {
  const selected = table.getFilteredSelectedRowModel().rows;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <IfAllowed permission={Permission.DELETE_SUPPLIER}>
        {selected.length > 0 && (
          <DeleteSuppliersDialog
            suppliers={selected.map((row) => row.original)}
            onSuccess={() => table.toggleAllRowsSelected(false)}
          />
        )}
      </IfAllowed>

      <IfAllowed permission={Permission.CREATE_SUPPLIER}>
        <CreateSupplierSheet />
      </IfAllowed>

      <TableExportActions
        table={table}
        resource="suppliers"
        filename="suppliers"
      />
    </div>
  );
}
