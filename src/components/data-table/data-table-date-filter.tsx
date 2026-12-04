"use client";

import type { Column } from "@tanstack/react-table";
import { CalendarIcon, XCircle } from "lucide-react";
import * as React from "react";
import type { DateRange } from "react-day-picker";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";
import { formatTableFilterDate, parseTableFilterDate, serializeTableFilterDate } from "@/lib/table-filter-date";

type DateSelection = Date[] | DateRange;

function getIsDateRange(value: DateSelection): value is DateRange {
  return value && typeof value === "object" && !Array.isArray(value);
}

function parseColumnFilterValue(value: unknown) {
  if (value === null || value === undefined) {
    return [];
  }

  if (Array.isArray(value)) {
    return value.map((item) => {
      if (typeof item === "number" || typeof item === "string") {
        return item;
      }
      return undefined;
    });
  }

  if (typeof value === "string" || typeof value === "number") {
    return [value];
  }

  return [];
}

interface DataTableDateFilterProps<TData> {
  column: Column<TData, unknown>;
  title?: string;
  multiple?: boolean;
}

export function DataTableDateFilter<TData>({
  column,
  title,
  multiple,
}: DataTableDateFilterProps<TData>) {
  const columnFilterValue = column.getFilterValue();
  const triggerRef = React.useRef<HTMLButtonElement>(null);

  const selectedDates = React.useMemo<DateSelection>(() => {
    if (!columnFilterValue) {
      return multiple ? { from: undefined, to: undefined } : [];
    }

    if (multiple) {
      const timestamps = parseColumnFilterValue(columnFilterValue);
      return {
        from: parseTableFilterDate(timestamps[0]),
        to: parseTableFilterDate(timestamps[1]),
      };
    }

    const timestamps = parseColumnFilterValue(columnFilterValue);
    const date = parseTableFilterDate(timestamps[0]);
    return date ? [date] : [];
  }, [columnFilterValue, multiple]);

  const onSelect = React.useCallback(
    (date: Date | DateRange | undefined) => {
      if (!date) {
        column.setFilterValue(undefined);
        return;
      }

      if (multiple && !("getTime" in date)) {
        const from = serializeTableFilterDate(date.from);
        const to = serializeTableFilterDate(date.to);
        column.setFilterValue(from !== undefined || to !== undefined
          ? [String(from ?? ""), String(to ?? "")]
          : undefined);
      } else if (!multiple && "getTime" in date) {
        column.setFilterValue(serializeTableFilterDate(date));
      }
    },
    [column, multiple]
  );

  const hasValue = React.useMemo(() => {
    if (multiple) {
      if (!getIsDateRange(selectedDates)) return false;
      return selectedDates.from || selectedDates.to;
    }
    if (!Array.isArray(selectedDates)) return false;
    return selectedDates.length > 0;
  }, [multiple, selectedDates]);

  const formatDateRange = React.useCallback((range: DateRange) => {
    if (!range.from && !range.to) return "";
    if (range.from && range.to && range.from.getTime() !== range.to.getTime()) {
      return `${formatTableFilterDate(range.from)} - ${formatTableFilterDate(range.to)}`;
    }
    return formatTableFilterDate(range.from ?? range.to);
  }, []);

  const label = React.useMemo(() => {
    if (multiple) {
      if (!getIsDateRange(selectedDates)) return null;

      const hasSelectedDates = selectedDates.from || selectedDates.to;
      const dateText = hasSelectedDates
        ? formatDateRange(selectedDates)
        : "Seleccionar rango de fechas";

      return (
        <span className="flex items-center gap-2">
          <span>{title}</span>
          {hasSelectedDates && (
            <>
              <Separator
                orientation="vertical"
                className="mx-0.5 data-[orientation=vertical]:h-4"
              />
              <span>{dateText}</span>
            </>
          )}
        </span>
      );
    }

    if (getIsDateRange(selectedDates)) return null;

    const hasSelectedDate = selectedDates.length > 0;
    const dateText = hasSelectedDate
      ? formatTableFilterDate(selectedDates[0])
      : "Seleccionar fecha";

    return (
      <span className="flex items-center gap-2">
        <span>{title}</span>
        {hasSelectedDate && (
          <>
            <Separator
              orientation="vertical"
              className="mx-0.5 data-[orientation=vertical]:h-4"
            />
            <span>{dateText}</span>
          </>
        )}
      </span>
    );
  }, [selectedDates, multiple, formatDateRange, title]);

  return (
    <div className="inline-flex min-w-0 items-center gap-1">
      <Popover>
        <PopoverTrigger asChild>
          <Button ref={triggerRef} type="button" variant="outline" size="sm" className="border-dashed font-normal">
            <CalendarIcon />
            {label}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          {multiple ? (
            <Calendar
              autoFocus
              captionLayout="dropdown"
              mode="range"
              selected={
                getIsDateRange(selectedDates)
                  ? selectedDates
                  : { from: undefined, to: undefined }
              }
              onSelect={onSelect}
            />
          ) : (
            <Calendar
              captionLayout="dropdown"
              mode="single"
              selected={
                !getIsDateRange(selectedDates) ? selectedDates[0] : undefined
              }
              onSelect={onSelect}
            />
          )}
        </PopoverContent>
      </Popover>
      {hasValue && (
        <Button type="button" variant="ghost" size="icon-sm" aria-label={`Limpiar filtro de ${title}`}
          onClick={() => {
            column.setFilterValue(undefined);
            triggerRef.current?.focus();
          }}
        >
          <XCircle />
        </Button>
      )}
    </div>
  );
}
