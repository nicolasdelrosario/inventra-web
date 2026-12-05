import type { Table } from "@tanstack/react-table";
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

interface DataTablePaginationProps<TData> extends React.ComponentProps<"div"> {
  table: Table<TData>;
  pageSizeOptions?: number[];
}

export function DataTablePagination<TData>({
  table,
  pageSizeOptions = [10, 20, 30, 40, 50],
  className,
  ...props
}: DataTablePaginationProps<TData>) {
  const pageCount = table.getPageCount();
  if (pageCount === 0) return null;

  const { pageIndex, pageSize } = table.getState().pagination;
  const canGoBack = table.getCanPreviousPage();
  const canGoForward = table.getCanNextPage();
  const canGoToLast = pageCount > 0 && canGoForward;
  const selectedCount = table.getFilteredSelectedRowModel().rows.length;
  const rowCount = table.getFilteredRowModel().rows.length;
  const sizes = pageSizeOptions.includes(pageSize)
    ? pageSizeOptions
    : [...pageSizeOptions, pageSize].sort((a, b) => a - b);

  return (
    <div
      className={cn(
        "flex w-full flex-col-reverse items-center gap-4 p-1 sm:flex-row sm:flex-wrap sm:gap-8",
        className
      )}
      {...props}
    >
      {selectedCount > 0 && (
        <div className="min-w-0 flex-1 text-sm text-muted-foreground [overflow-wrap:anywhere]">
          {selectedCount} de {rowCount} {rowCount === 1 ? "fila seleccionada" : "filas seleccionadas"}.
        </div>
      )}
      <div className="flex max-w-full flex-col-reverse items-center gap-4 sm:ml-auto sm:flex-row sm:flex-wrap sm:gap-6 lg:gap-8">
        <div className="flex min-w-0 max-w-full flex-wrap items-center justify-center gap-x-2">
          <p className="text-center text-sm font-medium [overflow-wrap:anywhere]">
            Filas por página
          </p>
          <Select
            value={`${pageSize}`}
            onValueChange={(value) => {
              table.setPageSize(Number(value));
            }}
          >
            <SelectTrigger
              aria-label="Filas por página"
              className="h-8 w-18 data-size:h-8"
            >
              <SelectValue placeholder={pageSize} />
            </SelectTrigger>
            <SelectContent side="top">
              {sizes.map((size) => (
                <SelectItem key={size} value={`${size}`}>
                  {size}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div aria-live="polite" aria-atomic="true" className="max-w-full text-center text-sm font-medium [overflow-wrap:anywhere]">
          Página {pageIndex + 1} de {pageCount === -1 ? "—" : pageCount}
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2 [&_button[aria-disabled=true]]:opacity-50">
          <Button
            aria-label="Ir a la primera página"
            variant="outline"
            size="icon"
            className="hidden size-8 lg:flex"
            aria-disabled={!canGoBack}
            tabIndex={canGoBack ? undefined : -1}
            onClick={() => { if (canGoBack) table.setPageIndex(0); }}
          >
            <ChevronsLeft />
          </Button>
          <Button
            aria-label="Ir a la página anterior"
            variant="outline"
            size="icon"
            className="size-8"
            aria-disabled={!canGoBack}
            tabIndex={canGoBack ? undefined : -1}
            onClick={() => { if (canGoBack) table.previousPage(); }}
          >
            <ChevronLeft />
          </Button>
          <Button
            aria-label="Ir a la página siguiente"
            variant="outline"
            size="icon"
            className="size-8"
            aria-disabled={!canGoForward}
            tabIndex={canGoForward ? undefined : -1}
            onClick={() => { if (canGoForward) table.nextPage(); }}
          >
            <ChevronRight />
          </Button>
          <Button
            aria-label="Ir a la última página"
            variant="outline"
            size="icon"
            className="hidden size-8 lg:flex"
            aria-disabled={!canGoToLast}
            tabIndex={canGoToLast ? undefined : -1}
            onClick={() => { if (canGoToLast) table.setPageIndex(pageCount - 1); }}
          >
            <ChevronsRight />
          </Button>
        </div>
      </div>
    </div>
  );
}
