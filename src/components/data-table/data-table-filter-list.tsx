"use client";

import type { Column, ColumnMeta, Table } from "@tanstack/react-table";
import {
  CalendarIcon,
  Check,
  ChevronsUpDown,
  GripVertical,
  ListFilter,
  Trash2,
} from "lucide-react";
import * as React from "react";

import { DataTableRemoveUnavailableOptions } from "@/components/data-table/data-table-filter-trigger";
import { DataTableRangeFilter } from "@/components/data-table/data-table-range-filter";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Faceted,
  FacetedBadgeList,
  FacetedContent,
  FacetedEmpty,
  FacetedGroup,
  FacetedInput,
  FacetedItem,
  FacetedList,
  FacetedTrigger,
} from "@/components/ui/faceted";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sortable,
  SortableContent,
  SortableItem,
  SortableItemHandle,
  SortableOverlay,
} from "@/components/ui/sortable";
import { dataTableConfig } from "@/config/data-table";
import { useAdvancedTableFilters } from "@/hooks/use-advanced-table-filters";
import { getAvailableFilterValues, getDefaultFilterOperator, getFilterOperators } from "@/lib/data-table";
import { valueForOperator } from "@/lib/filter-values";
import { generateId } from "@/lib/id";
import { formatTableFilterDate, parseTableFilterDate, serializeTableFilterDate } from "@/lib/table-filter-date";
import { cn } from "@/lib/utils";
import type {
  ExtendedColumnFilter,
  FilterOperator,
  JoinOperator,
} from "@/types/data-table";

import { DataTableRelativeDateFilter } from "./data-table-relative-date-filter";

const DEBOUNCE_MS = 300;
const THROTTLE_MS = 50;
const FILTER_SHORTCUT_KEY = "f";
const REMOVE_FILTER_SHORTCUTS = ["backspace", "delete"];
const JOIN_OPERATOR_LABELS = { and: "Y", or: "O" } satisfies Record<JoinOperator, string>;

interface DataTableFilterListProps<TData> extends React.ComponentProps<
  typeof PopoverContent
> {
  table: Table<TData>;
  debounceMs?: number;
  throttleMs?: number;
  shallow?: boolean;
  disabled?: boolean;
}

export function DataTableFilterList<TData>({
  table,
  debounceMs = DEBOUNCE_MS,
  throttleMs = THROTTLE_MS,
  shallow = true,
  disabled,
  ...props
}: DataTableFilterListProps<TData>) {
  const id = React.useId();
  const labelId = React.useId();
  const descriptionId = React.useId();
  const [open, setOpen] = React.useState(false);
  const addButtonRef = React.useRef<HTMLButtonElement>(null);

  const columns = React.useMemo(() => {
    return table
      .getAllColumns()
      .filter((column) => column.columnDef.enableColumnFilter);
  }, [table]);

  const { filters, setFilters, joinOperator, setJoinOperator, resetFilters: onFiltersReset } =
    useAdvancedTableFilters(table, columns.map((column) => column.id), { shallow, debounceMs, throttleMs });

  const onFilterAdd = React.useCallback(() => {
    const column = columns[0];

    if (!column) return;

    const variant = column.columnDef.meta?.variant ?? "text";
    const filter: ExtendedColumnFilter<TData> = {
      id: column.id as Extract<keyof TData, string>,
      value: "",
      variant,
      operator: getDefaultFilterOperator(variant),
      filterId: generateId({ length: 8 }),
    };
    setFilters((previous) => [...previous, filter]);
  }, [columns, setFilters]);

  const onFilterUpdate = React.useCallback(
    (
      filterId: string,
      updates: Partial<Omit<ExtendedColumnFilter<TData>, "filterId">>
    ) => {
      setFilters((previous) => previous.map((filter) => (
        filter.filterId === filterId ? { ...filter, ...updates } : filter
      )), true);
    },
    [setFilters]
  );

  const onFilterRemove = React.useCallback(
    (filterId: string) => {
      setFilters((previous) => previous.filter((filter) => filter.filterId !== filterId));
      requestAnimationFrame(() => {
        addButtonRef.current?.focus();
      });
    },
    [setFilters]
  );

  React.useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLTextAreaElement ||
        (event.target instanceof HTMLElement &&
          event.target.contentEditable === "true")
      ) {
        return;
      }

      if (
        event.key.toLowerCase() === FILTER_SHORTCUT_KEY &&
        (event.ctrlKey || event.metaKey) &&
        event.shiftKey
      ) {
        event.preventDefault();
        setOpen((prev) => !prev);
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const onTriggerKeyDown = React.useCallback(
    (event: React.KeyboardEvent<HTMLButtonElement>) => {
      if (
        REMOVE_FILTER_SHORTCUTS.includes(event.key.toLowerCase()) &&
        filters.length > 0
      ) {
        event.preventDefault();
        onFilterRemove(filters[filters.length - 1]?.filterId ?? "");
      }
    },
    [filters, onFilterRemove]
  );

  return (
    <Sortable
      value={filters}
      onValueChange={setFilters}
      getItemValue={(item) => item.filterId}
    >
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            size="sm"
            className="font-normal"
            onKeyDown={onTriggerKeyDown}
            disabled={disabled}
          >
            <ListFilter className="text-muted-foreground" />
            Filtros
            {filters.length > 0 && (
              <Badge
                variant="secondary"
                className="h-[18.24px] rounded-md px-[5.12px] font-mono text-[10.4px] font-normal"
              >
                {filters.length}
              </Badge>
            )}
          </Button>
        </PopoverTrigger>
        <PopoverContent
          aria-describedby={descriptionId}
          aria-labelledby={labelId}
          className={cn(
            "@container flex max-h-(--radix-popover-content-available-height) w-96 max-w-(--radix-popover-content-available-width) flex-col gap-3.5 p-4",
            filters.length > 0 && "w-184"
          )}
          {...props}
          collisionPadding={8}
        >
          <div className="flex shrink-0 flex-col gap-1">
            <h4 id={labelId} className="leading-none font-medium">
              {filters.length > 0
                ? "Filtros aplicados"
                : "Sin filtros aplicados"}
            </h4>
            <p
              id={descriptionId}
              className={cn(
                "text-sm text-muted-foreground",
                filters.length > 0 && "sr-only"
              )}
            >
              {filters.length > 0
                ? "Modifica los filtros para refinar los resultados."
                : "Añade filtros para refinar los resultados."}
            </p>
          </div>
          {filters.length > 0 ? (
            <SortableContent asChild>
              <div
                role="list"
                className="flex max-h-75 min-h-0 flex-col gap-2 overflow-y-auto overscroll-contain p-1"
              >
                {filters.map((filter, index) => (
                  <DataTableFilterItem<TData>
                    key={filter.filterId}
                    filter={filter}
                    index={index}
                    filterItemId={`${id}-filter-${filter.filterId}`}
                    joinOperator={joinOperator}
                    setJoinOperator={setJoinOperator}
                    columns={columns}
                    onFilterUpdate={onFilterUpdate}
                    onFilterRemove={onFilterRemove}
                  />
                ))}
              </div>
            </SortableContent>
          ) : null}
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <Button
              size="sm"
              className="rounded"
              ref={addButtonRef}
              onClick={onFilterAdd}
            >
              Añadir filtro
            </Button>
            {filters.length > 0 ? (
              <Button
                variant="outline"
                size="sm"
                className="rounded"
                onClick={onFiltersReset}
              >
                Quitar filtros
              </Button>
            ) : null}
          </div>
        </PopoverContent>
      </Popover>
      <SortableOverlay>
        <div className="size-full rounded-md border border-primary/40 bg-primary/10" />
      </SortableOverlay>
    </Sortable>
  );
}

interface DataTableFilterItemProps<TData> {
  filter: ExtendedColumnFilter<TData>;
  index: number;
  filterItemId: string;
  joinOperator: JoinOperator;
  setJoinOperator: (value: JoinOperator) => void;
  columns: Column<TData>[];
  onFilterUpdate: (
    filterId: string,
    updates: Partial<Omit<ExtendedColumnFilter<TData>, "filterId">>
  ) => void;
  onFilterRemove: (filterId: string) => void;
}

function DataTableFilterItem<TData>({
  filter,
  index,
  filterItemId,
  joinOperator,
  setJoinOperator,
  columns,
  onFilterUpdate,
  onFilterRemove,
}: DataTableFilterItemProps<TData>) {
  const [showFieldSelector, setShowFieldSelector] = React.useState(false);
  const [showOperatorSelector, setShowOperatorSelector] = React.useState(false);
  const [showValueSelector, setShowValueSelector] = React.useState(false);

  const column = columns.find((column) => column.id === filter.id);

  const joinOperatorListboxId = `${filterItemId}-join-operator-listbox`;
  const fieldListboxId = `${filterItemId}-field-listbox`;
  const operatorListboxId = `${filterItemId}-operator-listbox`;
  const inputId = `${filterItemId}-input`;

  const columnMeta = column?.columnDef.meta;
  const fieldLabel = columnMeta?.label ?? filter.id;
  const filterOperators = getFilterOperators(filter.variant);

  const onItemKeyDown = React.useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLTextAreaElement
      ) {
        return;
      }

      if (showFieldSelector || showOperatorSelector || showValueSelector) {
        return;
      }

      if (REMOVE_FILTER_SHORTCUTS.includes(event.key.toLowerCase())) {
        event.preventDefault();
        onFilterRemove(filter.filterId);
      }
    },
    [
      filter.filterId,
      showFieldSelector,
      showOperatorSelector,
      showValueSelector,
      onFilterRemove,
    ]
  );

  if (!column) return null;

  return (
    <SortableItem value={filter.filterId} asChild>
      <div
        role="listitem"
        id={filterItemId}
        tabIndex={-1}
        className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-2 border-b pb-2 last:border-b-0 last:pb-0 @min-[36rem]:grid-cols-[4.25rem_9rem_9.5rem_minmax(0,1fr)_auto_auto] @min-[36rem]:border-b-0 @min-[36rem]:pb-0"
        onKeyDown={onItemKeyDown}
      >
        <div className="col-span-full text-sm text-muted-foreground @min-[36rem]:col-auto">
          {index === 0 ? (
            "Condición"
          ) : index === 1 ? (
            <Select
              value={joinOperator}
              onValueChange={(value: JoinOperator) => setJoinOperator(value)}
            >
              <SelectTrigger
                aria-label="Seleccionar operador de unión"
                aria-controls={joinOperatorListboxId}
                size="sm"
                className="rounded"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent
                id={joinOperatorListboxId}
                position="popper"
                className="min-w-(--radix-select-trigger-width)"
              >
                {dataTableConfig.joinOperators.map((joinOperator) => (
                  <SelectItem key={joinOperator} value={joinOperator}>
                    {JOIN_OPERATOR_LABELS[joinOperator]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : (
            JOIN_OPERATOR_LABELS[joinOperator]
          )}
        </div>
        <Popover open={showFieldSelector} onOpenChange={setShowFieldSelector}>
          <PopoverTrigger asChild>
            <Button
              aria-controls={fieldListboxId}
              variant="outline"
              size="sm"
              className="col-span-full w-full min-w-0 justify-between rounded font-normal @min-[36rem]:col-auto"
            >
              <span className="truncate">{fieldLabel}</span>
              <ChevronsUpDown className="opacity-50" />
            </Button>
          </PopoverTrigger>
          <PopoverContent
            id={fieldListboxId}
            align="start"
            className="w-40 p-0"
          >
            <Command label="Buscar campos">
              <CommandInput placeholder="Buscar campos..." />
              <CommandList>
                <CommandEmpty>No se encontraron campos.</CommandEmpty>
                <CommandGroup>
                  {columns.map((column) => (
                    <CommandItem
                      key={column.id}
                      value={column.id}
                      keywords={[column.columnDef.meta?.label ?? column.id]}
                      onSelect={(value) => {
                        onFilterUpdate(filter.filterId, {
                          id: value as Extract<keyof TData, string>,
                          variant: column.columnDef.meta?.variant ?? "text",
                          operator: getDefaultFilterOperator(
                            column.columnDef.meta?.variant ?? "text"
                          ),
                          value: "",
                        });

                        setShowFieldSelector(false);
                      }}
                    >
                      <span className="truncate">
                        {column.columnDef.meta?.label ?? column.id}
                      </span>
                      <Check
                        className={cn(
                          "ml-auto",
                          column.id === filter.id ? "opacity-100" : "opacity-0"
                        )}
                      />
                    </CommandItem>
                  ))}
                </CommandGroup>
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>
        <Select
          open={showOperatorSelector}
          onOpenChange={setShowOperatorSelector}
          value={filter.operator}
          onValueChange={(value: FilterOperator) =>
            onFilterUpdate(filter.filterId, {
              operator: value,
              value: valueForOperator(filter.value, filter.variant, value, filter.operator),
            })
          }
        >
          <SelectTrigger
            aria-label={`Operador de ${fieldLabel}`}
            aria-controls={operatorListboxId}
            size="sm"
            className="col-span-full w-full min-w-0 rounded lowercase @min-[36rem]:col-auto"
          >
            <div className="min-w-0 truncate">
              <SelectValue placeholder={filter.operator} />
            </div>
          </SelectTrigger>
          <SelectContent id={operatorListboxId}>
            {filterOperators.map((operator) => (
              <SelectItem
                key={operator.value}
                value={operator.value}
                className="lowercase"
              >
                {operator.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="min-w-0">
          {onFilterInputRender({
            filter,
            inputId,
            column,
            columnMeta,
            onFilterUpdate,
            showValueSelector,
            setShowValueSelector,
          })}
        </div>
        <Button
          aria-label={`Quitar filtro de ${fieldLabel}`}
          aria-controls={filterItemId}
          variant="outline"
          size="icon-sm"
          className="rounded"
          onClick={() => onFilterRemove(filter.filterId)}
        >
          <Trash2 />
        </Button>
        <SortableItemHandle asChild>
          <Button
            aria-label={`Reordenar filtro de ${fieldLabel}`}
            variant="outline"
            size="icon-sm"
            className="rounded"
          >
            <GripVertical />
          </Button>
        </SortableItemHandle>
      </div>
    </SortableItem>
  );
}

function onFilterInputRender<TData>({
  filter,
  inputId,
  column,
  columnMeta,
  onFilterUpdate,
  showValueSelector,
  setShowValueSelector,
}: {
  filter: ExtendedColumnFilter<TData>;
  inputId: string;
  column: Column<TData>;
  columnMeta?: ColumnMeta<TData, unknown>;
  onFilterUpdate: (
    filterId: string,
    updates: Partial<Omit<ExtendedColumnFilter<TData>, "filterId">>
  ) => void;
  showValueSelector: boolean;
  setShowValueSelector: (value: boolean) => void;
}) {
  if (filter.operator === "isEmpty" || filter.operator === "isNotEmpty") {
    return (
      <div
        id={inputId}
        role="status"
        aria-label={`${columnMeta?.label} el filtro ${
          filter.operator === "isEmpty" ? "esta vacío" : "no está vacío"
        }`}
        aria-live="polite"
        className="h-7 w-full rounded border bg-transparent dark:bg-input/30"
      />
    );
  }

  switch (filter.variant) {
    case "text":
    case "number":
    case "range": {
      if (filter.operator === "isBetween") {
        return (
          <DataTableRangeFilter
            label={columnMeta?.label ?? column.id}
            unit={columnMeta?.unit}
            value={filter.value}
            inputId={inputId}
            onValueChange={(value) => onFilterUpdate(filter.filterId, { value })}
            className="[&_[data-slot='range-min']]:h-7 [&_[data-slot='range-max']]:h-7"
          />
        );
      }

      const isNumber =
        filter.variant === "number" || filter.variant === "range";

      return (
        <Input
          id={inputId}
          type={isNumber ? "number" : filter.variant}
          aria-label={`${columnMeta?.label} valor de filtro`}
          aria-describedby={`${inputId}-description`}
          inputMode={isNumber ? "numeric" : undefined}
          placeholder={columnMeta?.placeholder ?? "Escribe un valor..."}
          className="h-7 w-full rounded"
          defaultValue={
            typeof filter.value === "string" ? filter.value : undefined
          }
          onChange={(event) =>
            onFilterUpdate(filter.filterId, {
              value: event.target.value,
            })
          }
        />
      );
    }

    case "boolean": {
      if (Array.isArray(filter.value)) return null;

      const inputListboxId = `${inputId}-listbox`;

      return (
        <Select
          open={showValueSelector}
          onOpenChange={setShowValueSelector}
          value={filter.value}
          onValueChange={(value) =>
            onFilterUpdate(filter.filterId, {
              value,
            })
          }
        >
          <SelectTrigger
            id={inputId}
            aria-controls={inputListboxId}
            aria-label={`${columnMeta?.label} filtro booleano`}
            size="sm"
            className="w-full rounded"
          >
            <SelectValue placeholder={filter.value ? "Verdadero" : "Falso"} />
          </SelectTrigger>
          <SelectContent id={inputListboxId}>
            <SelectItem value="true">Verdadero</SelectItem>
            <SelectItem value="false">Falso</SelectItem>
          </SelectContent>
        </Select>
      );
    }

    case "select":
    case "multiSelect": {
      const inputListboxId = `${inputId}-listbox`;

      const multiple = filter.variant === "multiSelect";
      const selectedValues = (Array.isArray(filter.value) ? filter.value : [filter.value]).filter(Boolean);
      const availableValues = getAvailableFilterValues(selectedValues, columnMeta?.options ?? []);
      const hasUnavailable = availableValues.length < selectedValues.length;

      return (
        <Faceted
          open={showValueSelector}
          onOpenChange={setShowValueSelector}
          value={multiple ? selectedValues : selectedValues[0]}
          onValueChange={(value) => {
            onFilterUpdate(filter.filterId, {
              value,
            });
          }}
          multiple={multiple}
        >
          <FacetedTrigger asChild>
            <Button
              id={inputId}
              aria-controls={inputListboxId}
              aria-label={`${columnMeta?.label} valor de filtro${multiple ? "s" : ""}`}
              aria-describedby={`${inputId}-selection`}
              variant="outline"
              size="sm"
              className="w-full rounded font-normal"
            >
              <FacetedBadgeList
                id={`${inputId}-selection`}
                options={columnMeta?.options}
                max={1}
                placeholder={columnMeta?.placeholder ?? "Seleccionar opciones"}
              />
            </Button>
          </FacetedTrigger>
          <FacetedContent
            id={inputListboxId}
            className="w-50"
            footer={hasUnavailable && (
              <DataTableRemoveUnavailableOptions onRemove={() => {
                onFilterUpdate(filter.filterId, { value: multiple ? availableValues : (availableValues[0] ?? "") });
                setShowValueSelector(false);
              }} />
            )}
          >
            <FacetedInput
              aria-label={`Buscar opciones para ${columnMeta?.label}`}
              placeholder={columnMeta?.placeholder ?? "Buscar opciones..."}
            />
            <FacetedList>
              <FacetedEmpty>Opciones no encontradas.</FacetedEmpty>
              <FacetedGroup>
                {columnMeta?.options?.map((option) => (
                  <FacetedItem key={option.value} value={option.value}>
                    {option.icon && <option.icon />}
                    <span className="min-w-0 wrap-anywhere">{option.label}</span>
                    {option.count && (
                      <span className="ml-auto font-mono text-xs">
                        {option.count}
                      </span>
                    )}
                  </FacetedItem>
                ))}
              </FacetedGroup>
            </FacetedList>
          </FacetedContent>
        </Faceted>
      );
    }

    case "date":
    case "dateRange": {
      if (filter.operator === "isRelativeToToday") {
        return (
          <DataTableRelativeDateFilter
            id={inputId}
            label={columnMeta?.label ?? column.id}
            value={filter.value}
            className="w-full"
            open={showValueSelector}
            onOpenChange={setShowValueSelector}
            onApply={(value) => onFilterUpdate(filter.filterId, { value })}
          />
        );
      }

      const inputListboxId = `${inputId}-listbox`;

      const [from, to] = Array.isArray(filter.value) ? filter.value : [filter.value];
      const startDate = parseTableFilterDate(from);
      const endDate = parseTableFilterDate(to);

      const isSameDate =
        startDate &&
        endDate &&
        startDate.toDateString() === endDate.toDateString();

      const displayValue =
        filter.operator === "isBetween" && startDate && endDate && !isSameDate
          ? `${formatTableFilterDate(startDate)} - ${formatTableFilterDate(endDate)}`
          : startDate || endDate
            ? formatTableFilterDate(startDate ?? endDate)
            : "Selecciona una fecha...";

      return (
        <Popover open={showValueSelector} onOpenChange={setShowValueSelector}>
          <PopoverTrigger asChild>
            <Button
              id={inputId}
              aria-controls={inputListboxId}
              aria-label={`${columnMeta?.label} filtro por fecha`}
              variant="outline"
              size="sm"
              className={cn(
                "w-full justify-start rounded text-left font-normal",
                !filter.value && "text-muted-foreground"
              )}
            >
              <CalendarIcon />
              <span className="truncate">{displayValue}</span>
            </Button>
          </PopoverTrigger>
          <PopoverContent
            id={inputListboxId}
            align="start"
            className="w-auto p-0"
          >
            {filter.operator === "isBetween" ? (
              <Calendar
                aria-label={`Seleccionar rango de fechas para ${columnMeta?.label}`}
                autoFocus
                captionLayout="dropdown"
                mode="range"
                selected={{ from: startDate, to: endDate }}
                onSelect={(date) => {
                  onFilterUpdate(filter.filterId, {
                    value: date
                      ? [
                          String(serializeTableFilterDate(date.from) ?? ""),
                          String(serializeTableFilterDate(date.to) ?? ""),
                        ]
                      : [],
                  });
                }}
              />
            ) : (
              <Calendar
                aria-label={`Seleccionar fecha para ${columnMeta?.label}`}
                autoFocus
                captionLayout="dropdown"
                mode="single"
                selected={startDate}
                onSelect={(date) => {
                  onFilterUpdate(filter.filterId, {
                    value: String(serializeTableFilterDate(date) ?? ""),
                  });
                  setShowValueSelector(false);
                }}
              />
            )}
          </PopoverContent>
        </Popover>
      );
    }

    default:
      return null;
  }
}
