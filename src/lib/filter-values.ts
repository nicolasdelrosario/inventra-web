import type { FilterOperator, FilterVariant } from "@/types/data-table";

export function valueForOperator(
  value: string | string[],
  variant: FilterVariant,
  operator: FilterOperator
): string | string[] {
  if (operator === "isEmpty" || operator === "isNotEmpty") return "";
  if (variant !== "number" && variant !== "range") return value;

  if (operator === "isBetween") {
    return Array.isArray(value) ? value : [value, ""];
  }

  return Array.isArray(value) ? value.find((part) => part !== "") ?? "" : value;
}
