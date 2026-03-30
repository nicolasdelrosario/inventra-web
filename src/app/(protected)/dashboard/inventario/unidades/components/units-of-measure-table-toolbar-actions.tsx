"use client";

import type { Table } from "@tanstack/react-table";
import { Download } from "lucide-react";

import { CreateUnitOfMeasureSheet } from "@/app/(protected)/dashboard/inventario/unidades/components/create-unit-of-measure-sheet";
import { DeleteUnitsOfMeasureDialog } from "@/app/(protected)/dashboard/inventario/unidades/components/delete-units-of-measure-dialog";
import { Button } from "@/components/ui/button";
import { exportTableToCSV } from "@/lib/export";
import { UnitsOfMeasureService } from "@/models/units-of-measure/mvc/service";

type UnitsOfMeasure = Awaited<ReturnType<typeof UnitsOfMeasureService.getAll>>;
type UnitOfMeasure = UnitsOfMeasure["data"][number];

type Props = {
  table: Table<UnitOfMeasure>;
};

export function UnitsOfMeasureTableToolbarActions({ table }: Props) {
  const selected = table.getFilteredSelectedRowModel().rows;

  return (
    <div className="flex items-center gap-2">
      {selected.length > 0 && (
        <DeleteUnitsOfMeasureDialog
          unitsOfMeasure={selected.map((row) => row.original)}
          onSuccess={() => table.toggleAllRowsSelected(false)}
        />
      )}

      <CreateUnitOfMeasureSheet />

      <Button
        variant="outline"
        size="sm"
        onClick={() =>
          exportTableToCSV(table, {
            filename: "unidades-de-medida",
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
