"use client";

import type { Table } from "@tanstack/react-table";
import { Download } from "lucide-react";
import * as React from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Spinner } from "@/components/ui/spinner";
import {
  downloadCSV,
  EXPORT_ROW_LIMIT,
  type ExportResource,
  exportTableToCSV,
} from "@/lib/export";
import { getAllExportRows } from "@/lib/export-action";
import {
  confirmWorkspaceSession,
  readWorkspaceSessionKey,
  SESSION_CHANGE_EVENT,
  WORKSPACE_CHANGED_MESSAGE,
} from "@/lib/workspace-session";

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
  const [loading, setLoading] = React.useState(false);
  const [open, setOpen] = React.useState(false);
  const pending = React.useRef(false);
  const selectedCount = table.getFilteredSelectedRowModel().rows.length;
  const fields = table
    .getAllLeafColumns()
    .map((column) => column.id)
    .filter((id) => !excludeColumns.includes(id));

  const exportAll = async () => {
    if (pending.current) return;
    pending.current = true;
    const workspace = readWorkspaceSessionKey();
    setLoading(true);
    try {
      const search = new URLSearchParams(window.location.search);
      const queryKeys = table.options.meta?.queryKeys;
      if (queryKeys?.filterFlag) {
        const tableKeys = new Set(Object.values(queryKeys));
        for (const key of [...search.keys()]) {
          if (!tableKeys.has(key)) search.delete(key);
        }
      }
      const result = workspace
        ? await getAllExportRows(resource, search.toString(), scopeId, workspace)
        : null;
      if (!result || "workspaceChanged" in result || !(await confirmWorkspaceSession(workspace))) {
        window.dispatchEvent(new Event(SESSION_CHANGE_EVENT));
        toast.warning(WORKSPACE_CHANGED_MESSAGE);
        return;
      }
      const suffix = result.truncated ? `-truncados-a-${result.limit}` : "";
      downloadCSV(
        `${filename}-resultados${suffix}`,
        fields,
        result.rows.map((row) => fields.map((field) => row[field]))
      );
      if (result.truncated)
        toast.warning(
          `Exportación limitada a ${result.limit} filas; el resultado fue truncado.`
        );
      else
        toast.success(
          result.rows.length === 1
            ? "Se exportó 1 fila filtrada."
            : `Se exportaron ${result.rows.length} filas filtradas.`
        );
    } catch {
      toast.error("No se pudo exportar el resultado filtrado.");
    } finally {
      pending.current = false;
      setLoading(false);
    }
  };

  return (
    <DropdownMenu
      open={open}
      onOpenChange={(next) => {
        if (!next || !pending.current) setOpen(next);
      }}
    >
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" aria-disabled={loading || undefined} aria-busy={loading || undefined}>
          {loading ? <Spinner aria-hidden="true" /> : <Download className="size-4" aria-hidden="true" />}
          {loading ? "Preparando CSV…" : "Exportar"}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" aria-label="Alcance de exportación">
        <DropdownMenuItem
          onSelect={() =>
            exportTableToCSV(table, {
              filename,
              excludeColumns: excludeColumns as (
                | keyof TData
                | "select"
                | "actions"
              )[],
            })
          }
        >
          <Download className="size-4" /> Página actual
        </DropdownMenuItem>
        {selectedCount > 0 && (
          <DropdownMenuItem
            onSelect={() =>
              exportTableToCSV(table, {
                filename,
                excludeColumns: excludeColumns as (
                  | keyof TData
                  | "select"
                  | "actions"
                )[],
                onlySelected: true,
              })
            }
          >
            <Download className="size-4" /> Selección visible ({selectedCount})
          </DropdownMenuItem>
        )}
        <DropdownMenuItem
          disabled={loading}
          onSelect={exportAll}
        >
          <Download className="size-4" />{" "}
          {loading ? "Exportando…" : `Todos los resultados (máx. ${EXPORT_ROW_LIMIT})`}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
