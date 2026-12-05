"use client";

import type { Column } from "@tanstack/react-table";
import { PlusCircle } from "lucide-react";
import { useId } from "react";

import { DataTableFilterTrigger } from "@/components/data-table/data-table-filter-trigger";
import { DataTableRangeFilter } from "@/components/data-table/data-table-range-filter";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent } from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";
import { formatRangeFilterValue } from "@/lib/filter-values";

interface DataTableRangePopoverProps<TData> {
  column: Column<TData, unknown>;
  title: string;
}

export function DataTableRangePopover<TData>({ column, title }: DataTableRangePopoverProps<TData>) {
  const id = useId();
  const value = column.getFilterValue();
  const range = Array.isArray(value) ? value : undefined;
  const unit = column.columnDef.meta?.unit;
  const from = formatRangeFilterValue(range?.[0]);
  const to = formatRangeFilterValue(range?.[1]);
  const isFiltered = Boolean(from || to);
  const onReset = () => column.setFilterValue(undefined);

  return (
    <Popover>
      <DataTableFilterTrigger title={title} onClear={isFiltered ? onReset : undefined}>
        {!isFiltered && <PlusCircle />}
        <span>{title}</span>
        {isFiltered && (
          <>
            <Separator orientation="vertical" className="mx-0.5 data-[orientation=vertical]:h-4" />
            <span className="min-w-0 truncate">
              {from || "…"} – {to || "…"}{unit ? ` ${unit}` : ""}
            </span>
          </>
        )}
      </DataTableFilterTrigger>
      <PopoverContent align="start" aria-label={title} className="w-64 max-w-(--radix-popover-content-available-width)">
        <p className="font-medium">{title}{unit ? ` (${unit})` : ""}</p>
        <DataTableRangeFilter
          inputId={id}
          label={title}
          unit={unit}
          value={range}
          onValueChange={(bounds) => column.setFilterValue(bounds.some(Boolean) ? bounds : undefined)}
        />
        <Button
          aria-label={`Limpiar filtro de ${title}`}
          variant="outline"
          size="sm"
          className="self-end"
          disabled={!isFiltered}
          onClick={onReset}
        >
          Limpiar
        </Button>
      </PopoverContent>
    </Popover>
  );
}
