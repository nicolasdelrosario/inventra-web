import type { Column, ColumnDef } from "@tanstack/react-table";

import { dataTableConfig } from "@/config/data-table";
import type {
  ExtendedColumnFilter,
  FilterOperator,
  FilterVariant,
} from "@/types/data-table";

export function getLeafColumnDefinitions<TData>(
  columns: ColumnDef<TData>[]
): { id: string; column: ColumnDef<TData> }[] {
  return columns.flatMap((column) => {
    if ("columns" in column && column.columns?.length) {
      return getLeafColumnDefinitions(column.columns);
    }

    // Las claves con puntos se convierten igual que en TanStack Table.
    const accessorId = "accessorKey" in column && typeof column.accessorKey === "string"
      ? column.accessorKey.replaceAll(".", "_")
      : undefined;
    const id = column.id ?? (accessorId || undefined) ??
      (typeof column.header === "string" ? column.header : undefined);
    return id ? [{ id, column }] : [];
  });
}

export function getColumnPinningStyle<TData>({
  column,
  withBorder = false,
  selected = false,
}: {
  column: Column<TData>;
  withBorder?: boolean;
  selected?: boolean;
}): React.CSSProperties {
  const isPinned = column.getIsPinned();
  const isLastLeftPinnedColumn =
    isPinned === "left" && column.getIsLastColumn("left");
  const isFirstRightPinnedColumn =
    isPinned === "right" && column.getIsFirstColumn("right");

  return {
    boxShadow: withBorder
      ? isLastLeftPinnedColumn
        ? "-4px 0 4px -4px var(--border) inset"
        : isFirstRightPinnedColumn
          ? "4px 0 4px -4px var(--border) inset"
          : undefined
      : undefined,
    left: isPinned === "left" ? `${column.getStart("left")}px` : undefined,
    right: isPinned === "right" ? `${column.getAfter("right")}px` : undefined,
    position: isPinned ? "sticky" : "relative",
    background: isPinned ? (selected ? "var(--muted)" : "var(--background)") : undefined,
    width: column.getSize(),
    zIndex: isPinned ? 1 : undefined,
  };
}

export function getFilterOperators(filterVariant: FilterVariant) {
  const operatorMap: Record<
    FilterVariant,
    { label: string; value: FilterOperator }[]
  > = {
    text: dataTableConfig.textOperators,
    number: dataTableConfig.numericOperators,
    range: dataTableConfig.numericOperators,
    date: dataTableConfig.dateOperators,
    dateRange: dataTableConfig.dateOperators,
    boolean: dataTableConfig.booleanOperators,
    select: dataTableConfig.selectOperators,
    multiSelect: dataTableConfig.multiSelectOperators,
  };

  return operatorMap[filterVariant] ?? dataTableConfig.textOperators;
}

export function getDefaultFilterOperator(filterVariant: FilterVariant) {
  const operators = getFilterOperators(filterVariant);

  return operators[0]?.value ?? (filterVariant === "text" ? "iLike" : "eq");
}

export function getAvailableFilterValues(
  values: readonly string[],
  options: readonly { value: string }[],
) {
  const available = new Set(options.map(({ value }) => value));
  return values.filter((value) => available.has(value));
}

export function getValidFilters<TData>(
  filters: ExtendedColumnFilter<TData>[]
): ExtendedColumnFilter<TData>[] {
  return filters.filter(
    (filter) =>
      filter.operator === "isEmpty" ||
      filter.operator === "isNotEmpty" ||
      (Array.isArray(filter.value)
        ? filter.value.length > 0
        : filter.value !== "" &&
          filter.value !== null &&
          filter.value !== undefined)
  );
}
