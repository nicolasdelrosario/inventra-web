import {
  and,
  type AnyColumn,
  eq,
  getTableColumns,
  gt,
  gte,
  ilike,
  inArray,
  lt,
  lte,
  ne,
  not,
  notIlike,
  notInArray,
  or,
  type SQL,
  sql,
  type Table,
} from "drizzle-orm";

import { filterDateColumn } from "@/lib/filter-date-column";
import { normalizeNumericFilterValue } from "@/lib/filter-values";
import { solesToCents } from "@/lib/money";
import { filterReferenceColumn } from "@/lib/reference-filters";
import { isEmpty } from "@/server/db/utils";
import type { ExtendedColumnFilter, JoinOperator } from "@/types/data-table";

function numericFilterOperand(value: string, isPriceColumn: boolean) {
  const decimal = normalizeNumericFilterValue(value);
  if (decimal === null) throw new Error("Valor numérico de filtro inválido");

  const number = isPriceColumn ? solesToCents(decimal) : Number(decimal);
  if (!Number.isFinite(number)) {
    throw new Error("Valor numérico de filtro inválido");
  }
  const fractionalPart = decimal.split(".")[1] ?? "";
  // Keep ordinary comparisons on the integer column's native type.
  if (number >= -2147483648 && number <= 2147483647 && (isPriceColumn || !/[1-9]/.test(fractionalPart))) {
    return number;
  }
  return sql<number>`${isPriceColumn ? String(number) : decimal}::numeric`;
}

export function filterNumericRange(
  column: AnyColumn,
  [from, to]: string[],
  isPriceColumn = false
) {
  return and(
    from?.trim() ? gte(column, numericFilterOperand(from, isPriceColumn)) : undefined,
    to?.trim() ? lte(column, numericFilterOperand(to, isPriceColumn)) : undefined
  );
}

export function literalContainsPattern(value: string): string {
  return `%${value.trim().replace(/[\\%_]/g, "\\$&")}%`;
}

export function filterColumns<T extends Table>({
  table,
  filters,
  joinOperator,
  resolveFilter,
  relatedColumns,
  literalTextColumns,
}: {
  table: T;
  filters: ExtendedColumnFilter<T>[];
  joinOperator: JoinOperator;
  resolveFilter?: (filter: ExtendedColumnFilter<T>) => SQL | null | undefined;
  relatedColumns?: Record<string, AnyColumn>;
  literalTextColumns?: readonly string[];
}): SQL | undefined {
  const joinFn = joinOperator === "and" ? and : or;

  const conditions = filters.map((filter) => {
    const resolved = resolveFilter?.(filter);
    if (resolved !== undefined) return resolved ?? undefined;
    const column =
      relatedColumns && Object.hasOwn(relatedColumns, filter.id)
        ? relatedColumns[filter.id]!
        : getColumn(table, filter.id);

    if (column.getSQLType() === "uuid") return filterReferenceColumn(column, filter);

    if (filter.variant === "date" || filter.variant === "dateRange") {
      return column.dataType === "date"
        ? filterDateColumn(column, filter.operator, filter.value)
        : sql`false`;
    }

    switch (filter.operator) {
      case "iLike":
      case "notILike": {
        if (filter.variant !== "text" || typeof filter.value !== "string") return undefined;
        const pattern = literalTextColumns?.includes(filter.id)
          ? literalContainsPattern(filter.value)
          : `%${filter.value}%`;
        return filter.operator === "iLike" ? ilike(column, pattern) : notIlike(column, pattern);
      }

      case "eq":
        if (
          (filter.variant === "number" || filter.variant === "range") &&
          typeof filter.value === "string"
        ) {
          return eq(
            column,
            numericFilterOperand(
              filter.value,
              filter.id.toLowerCase().includes("price")
            )
          );
        }
        if (column.dataType === "boolean" && typeof filter.value === "string") {
          return eq(column, filter.value === "true");
        }
        return eq(column, filter.value);

      case "ne":
        if (
          (filter.variant === "number" || filter.variant === "range") &&
          typeof filter.value === "string"
        ) {
          return ne(
            column,
            numericFilterOperand(
              filter.value,
              filter.id.toLowerCase().includes("price")
            )
          );
        }
        if (column.dataType === "boolean" && typeof filter.value === "string") {
          return ne(column, filter.value === "true");
        }
        return ne(column, filter.value);

      case "inArray":
        if (Array.isArray(filter.value)) {
          return inArray(column, filter.value);
        }
        return undefined;

      case "notInArray":
        if (Array.isArray(filter.value)) {
          return notInArray(column, filter.value);
        }
        return undefined;

      case "lt":
        if (
          (filter.variant === "number" || filter.variant === "range") &&
          typeof filter.value === "string"
        ) {
          const isPriceColumn = filter.id.toLowerCase().includes("price");
          return lt(column, numericFilterOperand(filter.value, isPriceColumn));
        }
        return undefined;

      case "lte":
        if (
          (filter.variant === "number" || filter.variant === "range") &&
          typeof filter.value === "string"
        ) {
          const isPriceColumn = filter.id.toLowerCase().includes("price");
          return lte(column, numericFilterOperand(filter.value, isPriceColumn));
        }
        return undefined;

      case "gt":
        if (
          (filter.variant === "number" || filter.variant === "range") &&
          typeof filter.value === "string"
        ) {
          const isPriceColumn = filter.id.toLowerCase().includes("price");
          return gt(column, numericFilterOperand(filter.value, isPriceColumn));
        }
        return undefined;

      case "gte":
        if (
          (filter.variant === "number" || filter.variant === "range") &&
          typeof filter.value === "string"
        ) {
          const isPriceColumn = filter.id.toLowerCase().includes("price");
          return gte(column, numericFilterOperand(filter.value, isPriceColumn));
        }
        return undefined;

      case "isBetween":
        if (filter.variant === "number" || filter.variant === "range") {
          if (!Array.isArray(filter.value) || filter.value.length !== 2) {
            throw new Error("Rango numérico de filtro inválido");
          }
          return filterNumericRange(
            column,
            filter.value,
            filter.id.toLowerCase().includes("price")
          );
        }
        return undefined;

      case "isRelativeToToday":
        return sql`false`;

      case "isEmpty":
        return isEmpty(column);

      case "isNotEmpty":
        return not(isEmpty(column));

      default:
        throw new Error(`Unsupported operator: ${filter.operator}`);
    }
  });

  const validConditions = conditions.filter(
    (condition) => condition !== undefined
  );

  return validConditions.length > 0 ? joinFn(...validConditions) : undefined;
}

export function getColumn<T extends Table>(
  table: T,
  columnKey: keyof T
): AnyColumn {
  const columns = getTableColumns(table);
  if (!Object.hasOwn(columns, columnKey))
    throw new Error(`Campo de filtro no admitido: ${String(columnKey)}`);
  return columns[columnKey as string]!;
}
