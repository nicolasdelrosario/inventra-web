import { and, type AnyColumn, gte, isNotNull, isNull, lt, or, sql } from "drizzle-orm";

import { LIMA_TIME_ZONE } from "@/lib/lima-calendar";
import { getRelativeDateRange } from "@/lib/relative-date-filter";
import type { FilterOperator } from "@/types/data-table";

function utcDay(value: string | undefined) {
  if (!value) return undefined;
  if (!/^-?\d+$/.test(value)) return null;
  const date = new Date(Number(value));
  date.setUTCHours(0, 0, 0, 0);
  return date.getUTCFullYear() >= 1 && date.getUTCFullYear() <= 9999 ? date : null;
}

function shiftUtcDays(date: Date, days: number) {
  const shifted = new Date(date);
  shifted.setUTCDate(shifted.getUTCDate() + days);
  return shifted;
}

export function filterDateColumn(
  column: AnyColumn,
  operator: FilterOperator,
  value: string | string[],
  mode: "timestamp" | "calendarDate" = "timestamp"
) {
  const boundary = (date: Date) => mode === "calendarDate" ? date : sql`(
    make_date(${date.getUTCFullYear()}, ${date.getUTCMonth() + 1}, ${date.getUTCDate()})::timestamp AT TIME ZONE ${LIMA_TIME_ZONE}
  )`;

  if (operator === "isEmpty") return isNull(column);
  if (operator === "isNotEmpty") return isNotNull(column);
  if (operator === "isRelativeToToday") {
    const range = getRelativeDateRange(value);
    return range ? and(gte(column, boundary(range.start)), lt(column, boundary(range.end))) : sql`false`;
  }

  const [from, to] = Array.isArray(value) ? value : [value];
  const start = utcDay(from);
  const end = utcDay(to);
  if (start === null || end === null) return sql`false`;
  const lastDay = operator === "isBetween" ? end : start;
  const nextDay = lastDay ? shiftUtcDays(lastDay, 1) : undefined;
  if (nextDay && Number.isNaN(nextDay.getTime())) return sql`false`;
  if (operator === "isBetween") {
    return and(start ? gte(column, boundary(start)) : undefined, nextDay ? lt(column, boundary(nextDay)) : undefined);
  }
  if (!start || !nextDay) return undefined;

  const first = boundary(start);
  const last = boundary(nextDay);
  switch (operator) {
    case "eq": return and(gte(column, first), lt(column, last));
    case "ne": return or(lt(column, first), gte(column, last));
    case "lt": return lt(column, first);
    case "lte": return lt(column, last);
    case "gt": return gte(column, last);
    case "gte": return gte(column, first);
    default: return undefined;
  }
}
