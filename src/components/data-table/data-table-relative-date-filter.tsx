"use client";

import { CalendarClock } from "lucide-react";
import type { FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { getRelativeDateRange, parseRelativeDateFilter } from "@/lib/relative-date-filter";
import { cn } from "@/lib/utils";

const unitLabels = { days: "días", weeks: "semanas", months: "bloques de 30 días" };

type Props = {
  id: string;
  label: string;
  value: string | string[];
  className?: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onApply: (value: string) => void;
};

export function DataTableRelativeDateFilter({ id, label, value, className, open, onOpenChange, onApply }: Props) {
  const relative = parseRelativeDateFilter(value);
  const summary = relative ? `${relative.amount} ${unitLabels[relative.unit]}` : "Configurar";

  function apply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const filterValue = `${data.get("amount")} ${data.get("unit")}`;
    if (!getRelativeDateRange(filterValue)) {
      const input = event.currentTarget.elements.namedItem("amount") as HTMLInputElement;
      input.setCustomValidity("Ingresa una cantidad que produzca un intervalo válido.");
      input.reportValidity();
      return;
    }

    onApply(filterValue);
    onOpenChange(false);
  }

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>
        <Button id={id} type="button" variant="outline" size="sm"
          aria-label={`Fecha relativa de ${label}, ${summary}`}
          className={cn("h-7 justify-start font-normal", className)}
        >
          <CalendarClock className="size-3.5" />
          <span className="truncate">{summary}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" aria-label={`Configurar fecha relativa de ${label}`}
        className="w-72 max-w-[calc(100vw-2rem)]"
      >
        <form className="grid gap-3" onSubmit={apply}>
          <div className="grid grid-cols-[5rem_minmax(0,1fr)] gap-2">
            <label className="grid gap-1.5 text-sm font-medium">
              Cantidad
              <Input type="number" name="amount" required step={1}
                defaultValue={relative?.amount ?? 0}
                onInput={(event) => event.currentTarget.setCustomValidity("")}
              />
            </label>
            <label className="grid min-w-0 gap-1.5 text-sm font-medium">
              Unidad
              <select name="unit" defaultValue={relative?.unit ?? "days"}
                className="h-8 min-w-0 rounded-lg border border-input bg-background px-2 text-sm focus-visible:outline-ring"
              >
                <option value="days">Días</option>
                <option value="weeks">Semanas</option>
                <option value="months">Bloques de 30 días</option>
              </select>
            </label>
          </div>
          <p className="text-xs text-muted-foreground">
            Con 0 el intervalo empieza hoy en Lima. Una cantidad negativa lo desplaza hacia atrás.
          </p>
          <Button type="submit" size="sm" className="justify-self-end">Aplicar</Button>
        </form>
      </PopoverContent>
    </Popover>
  );
}
