"use client";

import type { Table } from "@tanstack/react-table";
import type * as React from "react";

import { DataTableViewOptions } from "@/components/data-table/data-table-view-options";
import { cn } from "@/lib/utils";

interface DataTableAdvancedToolbarProps<
  TData,
> extends React.ComponentProps<"div"> {
  table: Table<TData>;
}

export function DataTableAdvancedToolbar<TData>({
  table,
  children,
  className,
  ...props
}: DataTableAdvancedToolbarProps<TData>) {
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
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2 [&_button]:min-h-11 @min-[68rem]:[&_button]:min-h-8">
          {children}
        </div>
        <div className="flex min-w-0 flex-wrap items-center gap-2 @min-[68rem]:flex-nowrap">
          <DataTableViewOptions table={table} align="end" />
        </div>
      </div>
    </div>
  );
}
