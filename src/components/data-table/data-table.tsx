import { flexRender, type Table as TanstackTable } from "@tanstack/react-table";
import type * as React from "react";

import { DataTableExportProvider } from "@/components/data-table/data-table-export-provider";
import { DataTablePagination } from "@/components/data-table/data-table-pagination";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getColumnPinningStyle } from "@/lib/data-table";
import { cn } from "@/lib/utils";

interface DataTableProps<TData> extends React.ComponentProps<"div"> {
  label: string;
  table: TanstackTable<TData>;
  actionBar?: React.ReactNode;
}

export function DataTable<TData>({
  label,
  table,
  actionBar,
  children,
  className,
  ...props
}: DataTableProps<TData>) {
  const pageCount = table.getPageCount();
  const pageUnavailable = pageCount > 0 && table.getState().pagination.pageIndex >= pageCount;
  const rows = table.getRowModel().rows;

  return (
    <div
      className={cn("flex w-full min-w-0 flex-col gap-2.5", className)}
      {...props}
    >
      <DataTableExportProvider>
        {children}
        {!pageUnavailable &&
          actionBar &&
          table.getFilteredSelectedRowModel().rows.length > 0 &&
          actionBar}
      </DataTableExportProvider>
      <div className="relative min-w-0 overflow-hidden rounded-md border outline-offset-2 outline-ring has-[>[data-slot=table-container]:focus-visible]:outline-2">
        <Table aria-label={label} scrollLabel={rows.length ? label : undefined}>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <TableHead
                    key={header.id}
                    colSpan={header.colSpan}
                    style={{
                      ...getColumnPinningStyle({ column: header.column }),
                    }}
                  >
                    {header.isPlaceholder
                      ? null
                      : flexRender(
                          header.column.columnDef.header,
                          header.getContext()
                        )}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {rows.length ? (
              rows.map((row) => (
                <TableRow
                  key={row.id}
                  data-state={row.getIsSelected() ? "selected" : undefined}
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell
                      key={cell.id}
                      style={{
                      ...getColumnPinningStyle({ column: cell.column, selected: row.getIsSelected() }),
                      }}
                    >
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext()
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow aria-hidden="true">
                <TableCell
                  colSpan={Math.max(1, table.getVisibleLeafColumns().length)}
                  className="h-24 text-center"
                />
              </TableRow>
            )}
          </TableBody>
        </Table>
        {rows.length === 0 && (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 flex h-24 flex-col items-center justify-center gap-2 px-4 text-center text-sm text-muted-foreground">
            <p role="status">
              {pageUnavailable ? "Esta página ya no está disponible." : "Sin resultados."}
            </p>
            {pageUnavailable && (
              <Button
                variant="outline"
                size="sm"
                className="pointer-events-auto text-foreground"
                onClick={() => table.setPageIndex(pageCount - 1)}
              >
                Ir a la página {pageCount}
              </Button>
            )}
          </div>
        )}
      </div>
      {!pageUnavailable && <DataTablePagination table={table} />}
    </div>
  );
}
