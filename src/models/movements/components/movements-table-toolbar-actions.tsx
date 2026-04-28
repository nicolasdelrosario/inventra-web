"use client";

import type { Table } from "@tanstack/react-table";
import { Download } from "lucide-react";

import { Button } from "@/components/ui/button";
import { exportTableToCSV } from "@/lib/export";
import { CreateMovementSheet } from "@/models/movements/components/create-movement-sheet";
import { MovementsService } from "@/models/movements/mvc/service";

type Movements = Awaited<ReturnType<typeof MovementsService.getAll>>;
type Movement = Movements["data"][number];

type Props = {
  table: Table<Movement>;
};

export function MovementsTableToolbarActions({ table }: Props) {
  return (
    <div className="flex items-center gap-2">
      <CreateMovementSheet />

      <Button
        variant="outline"
        size="sm"
        onClick={() =>
          exportTableToCSV(table, {
            filename: "movimientos",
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
