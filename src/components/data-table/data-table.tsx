import { flexRender, type Table as TanstackTable } from "@tanstack/react-table";
import type * as React from "react";
import { useId } from "react";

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

function revealFocusedControl({ target }: React.FocusEvent<HTMLDivElement>) {
  if (!target.matches(":focus-visible")) return;

  const viewport = target.closest<HTMLDivElement>('[data-slot="table-container"]');
  const cell = target.closest<HTMLTableCellElement>("th, td");
  const row = cell?.parentElement;
  if (!row || !viewport || cell?.dataset.pinned || viewport.scrollWidth <= viewport.clientWidth) return;

  const leftPinned = row.querySelectorAll('[data-pinned="left"]');
  const rightPinned = row.querySelector('[data-pinned="right"]');
  if (!leftPinned.length && !rightPinned) return;

  const viewportBounds = viewport.getBoundingClientRect();
  const leftEdge = leftPinned[leftPinned.length - 1]?.getBoundingClientRect().right ?? viewportBounds.left;
  const rightEdge = rightPinned?.getBoundingClientRect().left ?? viewportBounds.right;
  const left = Math.max(viewportBounds.left, leftEdge) + 4;
  const right = Math.min(viewportBounds.right, rightEdge) - 4;
  if (left >= right) return;

  const bounds = target.getBoundingClientRect();
  if (bounds.left < left || bounds.width > right - left) {
    viewport.scrollLeft += bounds.left - left;
  } else if (bounds.right > right) {
    viewport.scrollLeft += bounds.right - right;
  }
}

export function DataTable<TData>({
  label,
  table,
  actionBar,
  children,
  className,
  ...props
}: DataTableProps<TData>) {
  const sortDescriptionId = useId();
  const sorting = table.getState().sorting.filter(({ id }) => table.getColumn(id)?.getCanSort());
  const primarySort = sorting[0];
  const sortDescription = sorting.map(({ id, desc }) => {
    const columnLabel = table.getColumn(id)?.columnDef.meta?.label ?? id;
    return `${columnLabel} en orden ${desc ? "descendente" : "ascendente"}`;
  });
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
      <div
        className="relative min-w-0 overflow-hidden rounded-md border outline-offset-2 outline-ring has-[>[data-slot=table-container]:focus-visible]:outline-2"
        onFocus={revealFocusedControl}
      >
        <p className="sr-only" id={sortDescriptionId} role="status">
          {sortDescription.length
            ? `Orden por ${sortDescription.join(", luego por ")}.`
            : "Sin criterios de orden seleccionados."}
        </p>
        <Table aria-label={label} aria-describedby={sortDescriptionId} scrollLabel={rows.length ? label : undefined}>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <TableHead
                    key={header.id}
                    colSpan={header.colSpan}
                    data-pinned={header.column.getIsPinned() || undefined}
                    aria-sort={
                      !header.isPlaceholder && primarySort?.id === header.column.id
                        ? primarySort.desc ? "descending" : "ascending"
                        : undefined
                    }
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
                      data-pinned={cell.column.getIsPinned() || undefined}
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
