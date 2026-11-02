import { Table } from "@tanstack/react-table";
import { Download, X } from "lucide-react";
import { useCallback } from "react";

import {
  ActionBar,
  ActionBarClose,
  ActionBarGroup,
  ActionBarItem,
  ActionBarSelection,
  ActionBarSeparator,
} from "@/components/ui/action-bar";
import { exportTableToCSV } from "@/lib/export";
import { MovementsService } from "@/models/movements/mvc/service";

type Movements = Awaited<ReturnType<typeof MovementsService.getAll>>;
type Movement = Movements["data"][number];

type Props = {
  table: Table<Movement>;
};

export function MovementsTableActionBar({ table }: Props) {
  const rows = table.getFilteredSelectedRowModel().rows;

  const onOpenChange = useCallback(
    (open: boolean) => {
      if (!open) table.toggleAllRowsSelected(false);
    },
    [table]
  );

  const onExport = useCallback(() => {
    exportTableToCSV(table, {
      filename: "movimientos",
      excludeColumns: ["select", "actions"],
      onlySelected: true,
    });
  }, [table]);

  return (
    <ActionBar open={rows.length > 0} onOpenChange={onOpenChange}>
      <ActionBarSelection>
        <span className="font-medium">{rows.length}</span>
        <span>{rows.length === 1 ? "seleccionado" : "seleccionados"}</span>
        <ActionBarSeparator />
        <ActionBarClose>
          <X />
        </ActionBarClose>
      </ActionBarSelection>

      <ActionBarSeparator />

      <ActionBarGroup>
        <ActionBarItem onClick={onExport}>
          <Download />
          Exportar selección visible
        </ActionBarItem>
      </ActionBarGroup>
    </ActionBar>
  );
}
