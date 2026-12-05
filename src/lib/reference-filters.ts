import { type AnyColumn, eq, inArray, isNotNull, isNull, ne, notInArray, sql } from "drizzle-orm";

import type { FilterItemSchema } from "@/lib/parsers";

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isReferenceId(value: string) {
  return uuidPattern.test(value);
}

export function filterReferenceIds(column: AnyColumn, value: string | string[]) {
  if (!value.length) return undefined;
  const ids = typeof value === "string" ? [value] : value;
  return ids.every(isReferenceId) ? inArray(column, ids) : sql`false`;
}

export function filterReferenceColumn(
  column: AnyColumn,
  { operator, value }: Pick<FilterItemSchema, "operator" | "value">
) {
  switch (operator) {
    case "isEmpty":
      return isNull(column);
    case "isNotEmpty":
      return isNotNull(column);
    case "eq":
    case "ne":
      if (typeof value !== "string" || !isReferenceId(value)) return sql`false`;
      return operator === "eq" ? eq(column, value) : ne(column, value);
    case "inArray":
    case "notInArray":
      if (!Array.isArray(value) || !value.every(isReferenceId)) return sql`false`;
      return operator === "inArray" ? inArray(column, value) : notInArray(column, value);
    default:
      return sql`false`;
  }
}
