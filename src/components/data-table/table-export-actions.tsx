"use client";

import type { Table } from "@tanstack/react-table";
import { Download } from "lucide-react";
import * as React from "react";
import { toast } from "sonner";

import { useDataTableExport } from "@/components/data-table/data-table-export-provider";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Spinner } from "@/components/ui/spinner";
import { EXPORT_ROW_LIMIT, type ExportResource, prepareTableCSV } from "@/lib/export";
import { getAllExportRows } from "@/lib/export-action";

export function TableExportActions<TData>({
  table,
  resource,
  filename,
  scopeId,
  excludeColumns = ["select", "actions"],
}: {
  table: Table<TData>;
  resource: ExportResource;
  filename: string;
  scopeId?: string;
  excludeColumns?: string[];
}) {
  const [open, setOpen] = React.useState(false);
  const { exporting, updating, exportCSV } = useDataTableExport();
  const preparing = exporting === "menu";
  const blocked = updating || Boolean(exporting);
  const selectedCount = table.getFilteredSelectedRowModel().rows.length;
  const fields = table
    .getAllLeafColumns()
    .map((column) => column.id)
    .filter((id) => !excludeColumns.includes(id));

  const exportVisible = (onlySelected: boolean) =>
    void exportCSV("menu", () => prepareTableCSV(table, { filename, excludeColumns, onlySelected }));

  const exportAll = () =>
    void exportCSV("menu", async (workspace) => {
      const search = new URLSearchParams(window.location.search);
      const queryKeys = table.options.meta?.queryKeys;
      if (queryKeys?.filterFlag) {
        const tableKeys = new Set(Object.values(queryKeys));
        for (const key of [...search.keys()]) {
          if (!tableKeys.has(key)) search.delete(key);
        }
      }
      const result = await getAllExportRows(resource, search.toString(), scopeId, workspace);
      if ("workspaceChanged" in result) return;

      const suffix = result.truncated ? `-truncados-a-${result.limit}` : "";
      return {
        filename: `${filename}-resultados${suffix}`,
        headers: fields,
        rows: result.rows.map((row) => fields.map((field) => row[field])),
        onDownloaded() {
          if (result.truncated) {
            toast.warning(`Exportación limitada a ${result.limit} filas; el resultado fue truncado.`);
          } else {
            toast.success(
              result.rows.length === 1
                ? "Se exportó 1 fila filtrada."
                : `Se exportaron ${result.rows.length} filas filtradas.`
            );
          }
        },
      };
    }, "No se pudo exportar el resultado filtrado.");

  return (
    <DropdownMenu
      open={open}
      onOpenChange={(next) => {
        if (!next || !blocked) setOpen(next);
      }}
    >
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="aria-disabled:opacity-50"
          aria-disabled={blocked || undefined}
          aria-busy={preparing || updating || undefined}
        >
          {preparing || updating ? <Spinner aria-hidden="true" /> : <Download className="size-4" aria-hidden="true" />}
          {preparing ? "Preparando CSV…" : updating ? "Actualizando resultados…" : "Exportar"}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" aria-label="Alcance de exportación">
        <DropdownMenuItem disabled={blocked} onSelect={() => exportVisible(false)}>
          <Download className="size-4" /> Página actual
        </DropdownMenuItem>
        {selectedCount > 0 && (
          <DropdownMenuItem disabled={blocked} onSelect={() => exportVisible(true)}>
            <Download className="size-4" /> Selección visible ({selectedCount})
          </DropdownMenuItem>
        )}
        <DropdownMenuItem disabled={blocked} onSelect={exportAll}>
          <Download className="size-4" /> Todos los resultados (máx. {EXPORT_ROW_LIMIT})
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
