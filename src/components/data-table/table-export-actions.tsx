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
import { buildCSV, exportTableToCSV } from "@/lib/export";
import { getAllExportRows } from "@/lib/export-action";

type Resource =
  | "categories"
  | "products"
  | "suppliers"
  | "warehouses"
  | "stocks"
  | "lots"
  | "movements"
  | "kardex"
  | "tags"
  | "units"
  | "members"
  | "options"
  | "variants"
  | "productSuppliers"
  | "movementItems";

export function TableExportActions<TData>({
  table,
  resource,
  filename,
  scopeId,
  excludeColumns = ["select", "actions"],
}: {
  table: Table<TData>;
  resource: Resource;
  filename: string;
  scopeId?: string;
  excludeColumns?: string[];
}) {
  const [loading, setLoading] = React.useState(false);
  const selectedCount = table.getFilteredSelectedRowModel().rows.length;
  const fields = table
    .getAllLeafColumns()
    .map((column) => column.id)
    .filter((id) => !excludeColumns.includes(id));

  const exportAll = async () => {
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
      const result = await getAllExportRows(
        resource,
        search.toString(),
        fields,
        scopeId
      );
      const csv = buildCSV(
        fields,
        result.rows.map((row) => fields.map((field) => row[field]))
      );
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${filename}.csv`;
      link.click();
      URL.revokeObjectURL(url);
      if (result.truncated)
        toast.warning(
          `Exportación limitada a ${result.limit} filas; el resultado fue truncado.`
        );
      else
        toast.success(`Se exportaron ${result.rows.length} filas filtradas.`);
    } catch {
      toast.error("No se pudo exportar el resultado filtrado.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm">
          <Download className="size-4" /> Exportar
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
                filename: `${filename}-seleccion`,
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
          {loading ? "Exportando…" : "Todos los resultados (máx. 1000)"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
