"use client";

import type { Table } from "@tanstack/react-table";

import { TableExportActions } from "@/components/data-table/table-export-actions";
import { CreateLotSheet, type LotPosition } from "@/models/lots/components/create-lot-sheet";
import { LotsService } from "@/models/lots/mvc/service";

type Lots = Awaited<ReturnType<typeof LotsService.getAll>>;
type Lot = Lots["data"][number];

type Props = {
  table: Table<Lot>;
  canCreate: boolean;
  createPosition?: LotPosition;
};

export function LotsTableToolbarActions({
  table,
  canCreate,
  createPosition,
}: Props) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {canCreate && (
        <CreateLotSheet
          key={createPosition ? `${createPosition.variantId}-${createPosition.warehouseId}` : "general"}
          position={createPosition}
        />
      )}

      <TableExportActions table={table} resource="lots" filename="lots" />
    </div>
  );
}
