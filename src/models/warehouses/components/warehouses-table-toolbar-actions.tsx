"use client";

import type { Table } from "@tanstack/react-table";

import IfAllowed from "@/components/common/if-allowed";
import { TableExportActions } from "@/components/data-table/table-export-actions";
import { Permission } from "@/lib/rbac/permissions";
import { CreateWarehouseSheet } from "@/models/warehouses/components/create-warehouse-sheet";
import type { WarehouseMembers } from "@/models/warehouses/components/warehouse-form";
import { WarehousesService } from "@/models/warehouses/mvc/service";

type Warehouses = Awaited<ReturnType<typeof WarehousesService.getAll>>;
type Warehouse = Warehouses["data"][number];

type Props = {
  table: Table<Warehouse>;
  members: WarehouseMembers;
};

export function WarehousesTableToolbarActions({ table, members }: Props) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <IfAllowed permission={Permission.CREATE_WAREHOUSE}>
        <CreateWarehouseSheet members={members} />
      </IfAllowed>

      <TableExportActions
        table={table}
        resource="warehouses"
        filename="warehouses"
      />
    </div>
  );
}
