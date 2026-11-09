"use client";

import type { Table } from "@tanstack/react-table";

import { TableExportActions } from "@/components/data-table/table-export-actions";
import { CreateMovementSheet } from "@/models/movements/components/create-movement-sheet";
import { MovementsService } from "@/models/movements/mvc/service";

type Movements = Awaited<ReturnType<typeof MovementsService.getAll>>;
type Movement = Movements["data"][number];

type Props = {
  table: Table<Movement>;
};

export function MovementsTableToolbarActions({ table }: Props) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <CreateMovementSheet />

      <TableExportActions table={table} resource="movements" filename="movements" />
    </div>
  );
}
