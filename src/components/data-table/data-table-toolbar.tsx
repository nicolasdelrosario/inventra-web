"use client";

import type { Column, Table } from "@tanstack/react-table";
import { ListFilter, X } from "lucide-react";
import * as React from "react";

import { DataTableDateFilter } from "@/components/data-table/data-table-date-filter";
import { DataTableFacetedFilter } from "@/components/data-table/data-table-faceted-filter";
import { DataTableSliderFilter } from "@/components/data-table/data-table-slider-filter";
import { DataTableViewOptions } from "@/components/data-table/data-table-view-options";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

interface DataTableToolbarProps<TData> extends React.ComponentProps<"div"> {
  table: Table<TData>;
}

export function DataTableToolbar<TData>({
  table,
  children,
  className,
  ...props
}: DataTableToolbarProps<TData>) {
  const isFiltered = table.getState().columnFilters.length > 0;
  const activeFilterCount = table.getState().columnFilters.length;

  const columns = React.useMemo(
    () => table.getAllColumns().filter((column) => column.getCanFilter()),
    [table]
  );

  const onReset = React.useCallback(() => {
    table.resetColumnFilters();
  }, [table]);

  return (
    <div className="@container w-full min-w-0">
      <div
        role="toolbar"
        aria-orientation="horizontal"
        className={cn(
          "flex w-full flex-col items-stretch gap-2 p-1 @min-[68rem]:flex-row @min-[68rem]:items-start @min-[68rem]:justify-between",
          className
        )}
        {...props}
      >
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
          <div className="@min-[68rem]:hidden">
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" className="min-h-11">
                  <ListFilter />
                  Filtros
                  {activeFilterCount > 0 && (
                    <span className="ml-1 rounded-full bg-primary px-1.5 text-xs text-primary-foreground">
                      {activeFilterCount}
                    </span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent
                align="start"
                className="w-[min(20rem,calc(100vw-2rem))]"
              >
                <div className="flex flex-col gap-2 [&_button]:min-h-11 [&_input]:min-h-11">
                  {columns.map((column) => (
                    <DataTableToolbarFilter key={column.id} column={column} />
                  ))}
                  {isFiltered && (
                    <Button
                      variant="outline"
                      className="min-h-11"
                      onClick={onReset}
                    >
                      <X />
                      Limpiar filtros
                    </Button>
                  )}
                </div>
              </PopoverContent>
            </Popover>
          </div>
          <div className="hidden min-w-0 flex-1 flex-wrap items-center gap-2 @min-[68rem]:flex">
            {columns.map((column) => (
              <DataTableToolbarFilter key={column.id} column={column} />
            ))}

            {isFiltered && (
              <Button
                aria-label="Restablecer filtros"
                variant="outline"
                size="sm"
                className="border-dashed"
                onClick={onReset}
              >
                <X />
                Limpiar
              </Button>
            )}
          </div>
        </div>

        <div className="flex min-w-0 flex-wrap items-center gap-2 @min-[68rem]:flex-nowrap [&_button]:min-h-11 @min-[68rem]:[&_button]:min-h-8">
          {children}
          <DataTableViewOptions table={table} align="end" />
        </div>
      </div>
    </div>
  );
}

interface DataTableToolbarFilterProps<TData> {
  column: Column<TData>;
}

function DataTableToolbarFilter<TData>({
  column,
}: DataTableToolbarFilterProps<TData>) {
  {
    const columnMeta = column.columnDef.meta;

    const onFilterRender = React.useCallback(() => {
      if (!columnMeta?.variant) return null;

      switch (columnMeta.variant) {
        case "text":
          return (
            <Input
              placeholder={columnMeta.placeholder ?? columnMeta.label}
              value={(column.getFilterValue() as string) ?? ""}
              onChange={(event) => column.setFilterValue(event.target.value)}
              className="h-8 w-40 lg:w-56"
            />
          );

        case "number":
          return (
            <div className="relative">
              <Input
                type="number"
                inputMode="numeric"
                placeholder={columnMeta.placeholder ?? columnMeta.label}
                value={(column.getFilterValue() as string) ?? ""}
                onChange={(event) => column.setFilterValue(event.target.value)}
                className={cn("h-8 w-30", columnMeta.unit && "pr-8")}
              />

              {columnMeta.unit && (
                <span className="absolute top-0 right-0 bottom-0 flex items-center rounded-r-md bg-accent px-2 text-sm text-muted-foreground">
                  {columnMeta.unit}
                </span>
              )}
            </div>
          );

        case "range":
          return (
            <DataTableSliderFilter
              column={column}
              title={columnMeta.label ?? column.id}
            />
          );

        case "date":
        case "dateRange":
          return (
            <DataTableDateFilter
              column={column}
              title={columnMeta.label ?? column.id}
              multiple={columnMeta.variant === "dateRange"}
            />
          );

        case "select":
        case "multiSelect":
          return (
            <DataTableFacetedFilter
              column={column}
              title={columnMeta.label ?? column.id}
              options={columnMeta.options ?? []}
              multiple={columnMeta.variant === "multiSelect"}
            />
          );

        default:
          return null;
      }
    }, [column, columnMeta]);

    return onFilterRender();
  }
}
