"use client";

import type { Column } from "@tanstack/react-table";
import { Check, PlusCircle } from "lucide-react";
import * as React from "react";

import { DataTableFilterTrigger, DataTableRemoveUnavailableOptions } from "@/components/data-table/data-table-filter-trigger";
import { Badge } from "@/components/ui/badge";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { Popover, PopoverContent } from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";
import { getAvailableFilterValues } from "@/lib/data-table";
import { cn } from "@/lib/utils";
import type { Option } from "@/types/data-table";

interface DataTableFacetedFilterProps<TData, TValue> {
  column?: Column<TData, TValue>;
  title?: string;
  options: Option[];
  multiple?: boolean;
}

export function DataTableFacetedFilter<TData, TValue>({
  column,
  title,
  options,
  multiple,
}: DataTableFacetedFilterProps<TData, TValue>) {
  const [open, setOpen] = React.useState(false);

  const columnFilterValue = column?.getFilterValue();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const selectedValues = new Set<string>(
    Array.isArray(columnFilterValue) ? columnFilterValue : []
  );
  const selectedOptions = options.filter((option) => selectedValues.has(option.value));
  const availableValues = getAvailableFilterValues([...selectedValues], options);
  const hasUnavailable = availableValues.length < selectedValues.size;

  const onItemSelect = React.useCallback(
    (option: Option, isSelected: boolean) => {
      if (!column) return;

      if (multiple) {
        const newSelectedValues = new Set(selectedValues);
        if (isSelected) {
          newSelectedValues.delete(option.value);
        } else {
          newSelectedValues.add(option.value);
        }
        const filterValues = Array.from(newSelectedValues);
        column.setFilterValue(filterValues.length ? filterValues : undefined);
      } else {
        column.setFilterValue(isSelected ? undefined : [option.value]);
        setOpen(false);
      }
    },
    [column, multiple, selectedValues]
  );

  const onReset = () => column?.setFilterValue(undefined);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <DataTableFilterTrigger
        title={title}
        onClear={selectedValues.size ? onReset : undefined}
      >
        {selectedValues.size === 0 && <PlusCircle />}
        {title}
        {selectedValues.size > 0 && (
          <>
            <Separator
              orientation="vertical"
              className="mx-0.5 data-[orientation=vertical]:h-4"
            />
            <Badge
              variant="secondary"
              className={cn("min-w-0 shrink rounded-sm px-1 font-normal", !hasUnavailable && "lg:hidden")}
            >
              <span className="truncate">{hasUnavailable ? "No disponible" : selectedValues.size}</span>
            </Badge>
            {!hasUnavailable && (
              <div className="hidden min-w-0 items-center gap-1 lg:flex">
                {selectedValues.size > 2 ? (
                  <Badge variant="secondary" className="min-w-0 shrink rounded-sm px-1 font-normal">
                    <span className="truncate">{selectedValues.size} seleccionados</span>
                  </Badge>
                ) : (
                  selectedOptions.map((option) => (
                    <Badge
                      variant="secondary"
                      key={option.value}
                      className="min-w-0 shrink rounded-sm px-1 font-normal"
                    >
                      <span className="truncate">{option.label}</span>
                    </Badge>
                  ))
                )}
              </div>
            )}
          </>
        )}
      </DataTableFilterTrigger>
      <PopoverContent className="w-50 gap-0 p-0" align="start">
        <Command>
          <CommandInput placeholder={title} />
          <CommandList className="max-h-full">
            <CommandEmpty>No se encontraron resultados.</CommandEmpty>
            <CommandGroup className="max-h-75 scroll-py-1 overflow-x-hidden overflow-y-auto">
              {options.map((option) => {
                const isSelected = selectedValues.has(option.value);

                return (
                  <CommandItem
                    key={option.value}
                    value={option.value}
                    keywords={[option.label]}
                    onSelect={() => onItemSelect(option, isSelected)}
                  >
                    <div
                      className={cn(
                        "flex size-4 shrink-0 items-center justify-center rounded-sm border border-primary",
                        isSelected
                          ? "bg-primary"
                          : "opacity-50 [&_svg]:invisible"
                      )}
                    >
                      <Check />
                    </div>
                    {option.icon && <option.icon />}
                    <span className="min-w-0 wrap-anywhere">{option.label}</span>
                    {option.count && (
                      <span className="ml-auto font-mono text-xs">
                        {option.count}
                      </span>
                    )}
                  </CommandItem>
                );
              })}
            </CommandGroup>
            {selectedValues.size > 0 && (
              <>
                <CommandSeparator />
                <CommandGroup>
                  <CommandItem
                    onSelect={onReset}
                    className="justify-center text-center"
                  >
                    Limpiar filtros
                  </CommandItem>
                </CommandGroup>
              </>
            )}
          </CommandList>
        </Command>
        {hasUnavailable && (
          <DataTableRemoveUnavailableOptions onRemove={() => {
            column?.setFilterValue(availableValues.length ? availableValues : undefined);
            setOpen(false);
          }} />
        )}
      </PopoverContent>
    </Popover>
  );
}
