"use client";

import type { Table } from "@tanstack/react-table";
import { Download, X } from "lucide-react";
import type { ReactNode } from "react";

import { useDataTableExport } from "@/components/data-table/data-table-export-provider";
import {
  ActionBar,
  ActionBarClose,
  ActionBarGroup,
  ActionBarItem,
  ActionBarSelection,
} from "@/components/ui/action-bar";
import { Spinner } from "@/components/ui/spinner";
import { prepareTableCSV } from "@/lib/export";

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
  const { exporting, updating, exportCSV } = useDataTableExport();
  const preparing = exporting === "selection";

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
          aria-disabled={updating || Boolean(exporting) || undefined}
          aria-busy={preparing || updating || undefined}
          className="aria-disabled:opacity-50"
          onClick={() => void exportCSV("selection", () =>
            prepareTableCSV(table, {
              filename,
              excludeColumns: ["select", "actions"],
              onlySelected: true,
            })
          )}
          onSelect={(event) => event.preventDefault()}
        >
          {preparing || updating ? <Spinner aria-hidden="true" /> : <Download aria-hidden="true" />}
          {preparing ? "Preparando CSV…" : updating ? "Actualizando…" : "Exportar selección"}
        </ActionBarItem>
        {children}
      </ActionBarGroup>
    </ActionBar>
  );
}
