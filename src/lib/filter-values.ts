import type { FilterOperator, FilterVariant } from "@/types/data-table";

export function formatRangeFilterValue(value: string | number | undefined) {
  if (value === undefined || value === "") return "";
  const number = Number(value);
  return Number.isFinite(number) ? number.toString() : "";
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
