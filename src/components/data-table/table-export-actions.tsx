"use client";

import type { Table } from "@tanstack/react-table";
import { Download } from "lucide-react";
import * as React from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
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
      const result = await getAllExportRows(
        resource,
        window.location.search.slice(1),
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
    <div
      className="flex flex-wrap items-center gap-2"
      aria-label="Alcance de exportación"
    >
      <Button
        variant="outline"
        size="sm"
        onClick={() =>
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
      </Button>
      {selectedCount > 0 && (
        <Button
          variant="outline"
          size="sm"
          onClick={() =>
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
        </Button>
      )}
      <Button
        variant="outline"
        size="sm"
        disabled={loading}
        onClick={exportAll}
      >
        <Download className="size-4" />{" "}
        {loading ? "Exportando…" : "Todos los resultados (máx. 1000)"}
      </Button>
    </div>
  );
}
