"use client";

import type { Table } from "@tanstack/react-table";
import { Download, X } from "lucide-react";
import type { ReactNode } from "react";

import {
  ActionBar,
  ActionBarClose,
  ActionBarGroup,
  ActionBarItem,
  ActionBarSelection,
} from "@/components/ui/action-bar";
import { exportTableToCSV } from "@/lib/export";

type Props<TData> = {
  table: Table<TData>;
  filename?: string;
  children?: ReactNode;
};

export function DataTableSelectionActions<TData>({
  table,
  filename,
  children,
}: Props<TData>) {
  const count = table.getFilteredSelectedRowModel().rows.length;

  return (
    <ActionBar
      open={count > 0}
      onOpenChange={(open) => {
        if (!open) table.resetRowSelection(true);
      }}
      className="sticky top-2 z-20"
    >
      <ActionBarSelection>
        {count} {count === 1 ? "fila seleccionada" : "filas seleccionadas"}
        <ActionBarClose className="ml-0.5 inline-flex size-6 items-center justify-center">
          <X />
        </ActionBarClose>
      </ActionBarSelection>
      <ActionBarGroup className="min-w-0 flex-wrap">
        <ActionBarItem
          onClick={() => {
            exportTableToCSV(table, {
              filename,
              excludeColumns: ["select", "actions"],
              onlySelected: true,
            });
          }}
          onSelect={(event) => event.preventDefault()}
        >
          <Download />
          Exportar selección
        </ActionBarItem>
        {children}
      </ActionBarGroup>
    </ActionBar>
  );
}
