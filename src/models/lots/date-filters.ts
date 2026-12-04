import { and, type AnyColumn, gte, isNotNull, isNull, lt, or, sql } from "drizzle-orm";

import { currentLotCalendarDate } from "@/models/lots/calendar";
import type { FilterOperator } from "@/types/data-table";

function utcDay(value: string | undefined) {
  if (!value) return undefined;
  if (!/^-?\d+$/.test(value)) return null;
  const date = new Date(Number(value));
  date.setUTCHours(0, 0, 0, 0);
  return Number.isNaN(date.getTime()) ? null : date;
}

function shiftUtcDays(date: Date, days: number) {
  const shifted = new Date(date);
  shifted.setUTCDate(shifted.getUTCDate() + days);
  return shifted;
}

export function filterLotDate(
  column: AnyColumn,
  operator: FilterOperator,
  value: string | string[]
) {
  if (operator === "isEmpty") return isNull(column);
  if (operator === "isNotEmpty") return isNotNull(column);
  if (operator === "isRelativeToToday" && typeof value === "string") {
    const [amount, unit] = value.split(" ");
    const period = unit === "days" ? 1 : unit === "weeks" ? 7 : unit === "months" ? 30 : 0;
    const offset = Number(amount);
    if (!period || !amount || !Number.isSafeInteger(offset)) return undefined;
    const start = shiftUtcDays(currentLotCalendarDate(), offset * period);
    const end = shiftUtcDays(start, period);
    if (Number.isNaN(end.getTime())) return sql`false`;
    return and(gte(column, start), lt(column, end));
  }

  const [from, to] = Array.isArray(value) ? value : [value];
  const start = utcDay(from);
  const end = utcDay(to);
  if (start === null || end === null) return sql`false`;
  const lastDay = operator === "isBetween" ? end : start;
  const nextDay = lastDay ? shiftUtcDays(lastDay, 1) : undefined;
  if (nextDay && Number.isNaN(nextDay.getTime())) return sql`false`;
  if (operator === "isBetween") {
    return and(start ? gte(column, start) : undefined, nextDay ? lt(column, nextDay) : undefined);
  }
  if (!start || !nextDay) return undefined;

  switch (operator) {
    case "eq": return and(gte(column, start), lt(column, nextDay));
    case "ne": return or(lt(column, start), gte(column, nextDay));
    case "lt": return lt(column, start);
    case "lte": return lt(column, nextDay);
    case "gt": return gte(column, nextDay);
    case "gte": return gte(column, start);
    default: return undefined;
  }
}
