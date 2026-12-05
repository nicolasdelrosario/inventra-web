"use client";

import type { ComponentProps } from "react";

import { Input } from "@/components/ui/input";
import { formatRangeFilterValue, normalizeNumericFilterValue } from "@/lib/filter-values";
import { cn } from "@/lib/utils";

interface DataTableRangeFilterProps extends Omit<ComponentProps<"div">, "onChange"> {
  label: string;
  unit?: string;
  inputId: string;
  value: string | (string | number)[] | undefined;
  onValueChange: (value: [string, string]) => void;
}

export function DataTableRangeFilter({
  label,
  unit,
  inputId,
  value,
  onValueChange,
  className,
  ...props
}: DataTableRangeFilterProps) {
  const [lower, upper] = Array.isArray(value) ? value : [value];
  const from = formatRangeFilterValue(lower);
  const to = formatRangeFilterValue(upper);
  const unitLabel = unit ? ` (${unit})` : "";

  function updateBound(input: HTMLInputElement, isLower: boolean) {
    if (input.validity.badInput || (input.value !== "" && normalizeNumericFilterValue(input.value) === null)) return;
    onValueChange(isLower ? [input.value, to] : [from, input.value]);
  }

  return (
    <div data-slot="range" className={cn("flex w-full items-center gap-2", className)} {...props}>
      <Input
        id={`${inputId}-min`}
        type="number"
        aria-label={`${label} valor mínimo del filtro${unitLabel}`}
        data-slot="range-min"
        inputMode="decimal"
        step={unit === "S/" ? "0.01" : "any"}
        placeholder="Desde"
        className="h-8 w-full rounded"
        value={from}
        onChange={(event) => updateBound(event.currentTarget, true)}
      />
      <Input
        id={`${inputId}-max`}
        type="number"
        aria-label={`${label} valor máximo del filtro${unitLabel}`}
        data-slot="range-max"
        inputMode="decimal"
        step={unit === "S/" ? "0.01" : "any"}
        placeholder="Hasta"
        className="h-8 w-full rounded"
        value={to}
        onChange={(event) => updateBound(event.currentTarget, false)}
      />
    </div>
  );
}
