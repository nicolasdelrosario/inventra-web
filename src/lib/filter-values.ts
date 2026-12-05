import type { FilterOperator, FilterVariant } from "@/types/data-table";

export function normalizeNumericFilterValue(value: string) {
  const normalized = value.trim().replace(",", ".");
  return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(normalized) && Number.isFinite(Number(normalized))
    ? normalized
    : null;
}

export function formatRangeFilterValue(value: string | number | undefined) {
  return normalizeNumericFilterValue(String(value ?? ""))?.replace(/^\+|\.$/g, "") ?? "";
}

export function valueForOperator(
  value: string | string[],
  variant: FilterVariant,
  operator: FilterOperator,
  previousOperator?: FilterOperator
): string | string[] {
  if (operator === "isEmpty" || operator === "isNotEmpty") return "";
  if (operator === "isRelativeToToday" || previousOperator === "isRelativeToToday") {
    return "";
  }
  if (variant !== "number" && variant !== "range") return value;

  if (operator === "isBetween") {
    return Array.isArray(value) ? value : [value, ""];
  }

  return Array.isArray(value) ? value.find((part) => part !== "") ?? "" : value;
}
