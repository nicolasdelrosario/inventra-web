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
  return (
    <div
      className={cn(
        "flex w-full flex-col-reverse items-center justify-between gap-4 p-1 sm:flex-row sm:flex-wrap sm:gap-8",
        className
      )}
      {...props}
    >
      <div className="min-w-0 flex-1 text-sm text-muted-foreground [overflow-wrap:anywhere]">
        {table.getFilteredSelectedRowModel().rows.length} de{" "}
        {table.getFilteredRowModel().rows.length} fila(s) seleccionada(s).
      </div>
      <div className="flex max-w-full flex-col-reverse items-center gap-4 sm:flex-row sm:flex-wrap sm:gap-6 lg:gap-8">
        <div className="flex min-w-0 max-w-full flex-wrap items-center justify-center gap-x-2">
          <p className="text-center text-sm font-medium [overflow-wrap:anywhere]">
            Filas por página
          </p>
          <Select
            value={`${table.getState().pagination.pageSize}`}
            onValueChange={(value) => {
              table.setPageSize(Number(value));
            }}
          >
            <SelectTrigger
              aria-label="Filas por página"
              className="h-10 w-18 shrink-0 data-size:h-10 sm:h-8 sm:data-size:h-8"
            >
              <SelectValue placeholder={table.getState().pagination.pageSize} />
            </SelectTrigger>
            <SelectContent side="top">
              {pageSizeOptions.map((pageSize) => (
                <SelectItem key={pageSize} value={`${pageSize}`}>
                  {pageSize}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="max-w-full text-center text-sm font-medium [overflow-wrap:anywhere]">
          {table.getPageCount() === 0 ? (
            "Página 0 de 0"
          ) : (
            <>
              Página {table.getState().pagination.pageIndex + 1} de{" "}
              {table.getPageCount() === -1 ? "—" : table.getPageCount()}
            </>
          )}
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <Button
            aria-label="Ir a la primera página"
            variant="outline"
            size="icon"
            className="hidden size-10 shrink-0 lg:flex sm:size-8"
            onClick={() => table.setPageIndex(0)}
            disabled={table.getPageCount() === 0 || !table.getCanPreviousPage()}
          >
            <ChevronsLeft />
          </Button>
          <Button
            aria-label="Ir a la página anterior"
            variant="outline"
            size="icon"
            className="size-10 shrink-0 sm:size-8"
            onClick={() => table.previousPage()}
            disabled={table.getPageCount() === 0 || !table.getCanPreviousPage()}
          >
            <ChevronLeft />
          </Button>
          <Button
            aria-label="Ir a la página siguiente"
            variant="outline"
            size="icon"
            className="size-10 shrink-0 sm:size-8"
            onClick={() => table.nextPage()}
            disabled={table.getPageCount() === 0 || !table.getCanNextPage()}
          >
            <ChevronRight />
          </Button>
          <Button
            aria-label="Ir a la última página"
            variant="outline"
            size="icon"
            className="hidden size-10 shrink-0 lg:flex sm:size-8"
            onClick={() => table.setPageIndex(table.getPageCount() - 1)}
            disabled={table.getPageCount() <= 0 || !table.getCanNextPage()}
          >
            <ChevronsRight />
          </Button>
        </div>
      </div>
    </div>
  );
}
