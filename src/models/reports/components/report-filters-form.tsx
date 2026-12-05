"use client";

import Link from "next/link";
import { useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MOVEMENT_TYPE_LABEL } from "@/core/constants";
import { Routes } from "@/core/routes";
import type { CatalogOption } from "@/models/products/components/catalog-picker";
import { reportLabels } from "@/models/reports/columns";
import { ReportProductFilter } from "@/models/reports/components/report-product-filter";
import type { ReportFilters } from "@/models/reports/schemas";

type Props = {
  initialReport: ReportFilters["report"];
  from?: string;
  to?: string;
  product?: CatalogOption;
  warehouseId?: string;
  warehouses: { id: string; name: string }[];
  movementType?: ReportFilters["movementType"];
  positiveStock?: ReportFilters["positiveStock"];
  error?: { message: string; field?: string };
};

const fieldClass = "grid min-w-0 gap-1.5 text-sm font-medium";
const selectClass = "h-9 w-full min-w-0 rounded-lg border border-input bg-background px-2.5 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive md:text-sm";

export function ReportFiltersForm({
  initialReport,
  from,
  to,
  product,
  warehouseId,
  warehouses,
  movementType,
  positiveStock,
  error,
}: Props) {
  const applied: {
    from: string;
    to: string;
    warehouseId: string;
    movementType: string;
    positiveStock: string;
    product?: CatalogOption;
  } = {
    from: from ?? "", to: to ?? "", warehouseId: warehouseId ?? "",
    movementType: movementType ?? "", positiveStock: positiveStock ?? "", product,
  };
  const [draft, setDraft] = useState({ report: initialReport, ...applied });
  const submitRef = useRef<HTMLButtonElement>(null);
  const { report, ...fields } = draft;
  const usesMovementFilters = report === "movements";
  const usesWarehouse = report !== "low-stock";
  const usesBalance = report === "stock" || report === "warehouse";
  const hasChanges = report !== initialReport || fields.product?.id !== product?.id ||
    (usesWarehouse && fields.warehouseId !== applied.warehouseId) ||
    (usesBalance && fields.positiveStock !== applied.positiveStock) ||
    (usesMovementFilters && (fields.movementType !== applied.movementType ||
      fields.from !== applied.from || fields.to !== applied.to));
  const canClear = Boolean(error) || Object.values(applied).some(Boolean) || Object.values(fields).some(Boolean);

  function clearFilters() {
    submitRef.current?.focus();
    setDraft({ report, from: "", to: "", warehouseId: "", movementType: "", positiveStock: "", product: undefined });
  }

  const fieldError = (field: string) => error?.field === field ? "report-error" : undefined;
  const fieldErrorProps = (field: string) => ({
    "aria-invalid": Boolean(fieldError(field)) || undefined,
    "aria-describedby": fieldError(field),
  });

  return (
    <form action={Routes.reports.path} aria-label="Filtros del reporte" className="grid min-w-0 gap-3 border-b pb-6">
      <div className="grid min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <label className={fieldClass}>
          Tipo de reporte
          <select
            className={selectClass}
            name="report"
            value={report}
            onChange={(event) => setDraft({ ...draft, report: event.currentTarget.value as ReportFilters["report"] })}
            {...fieldErrorProps("report")}
          >
            {Object.entries(reportLabels).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </label>
        <ReportProductFilter
          selected={fields.product}
          errorId={fieldError("productId")}
          onChange={(product) => setDraft({ ...draft, product })}
        />
        <label className={fieldClass} hidden={!usesWarehouse}>
          Almacén
          <select
            className={selectClass}
            name="warehouseId"
            value={fields.warehouseId}
            onChange={(event) => setDraft({ ...draft, warehouseId: event.currentTarget.value })}
            disabled={!usesWarehouse}
            {...fieldErrorProps("warehouseId")}
          >
            <option value="">Todos los almacenes</option>
            {warehouses.map((warehouse) => (
              <option key={warehouse.id} value={warehouse.id}>{warehouse.name}</option>
            ))}
          </select>
        </label>
        <label className={fieldClass} hidden={!usesBalance}>
          Saldo
          <select
            className={selectClass}
            name="positiveStock"
            value={fields.positiveStock}
            onChange={(event) => setDraft({ ...draft, positiveStock: event.currentTarget.value })}
            disabled={!usesBalance}
            {...fieldErrorProps("positiveStock")}
          >
            <option value="">Todos los saldos</option>
            <option value="true">Con existencias físicas</option>
          </select>
        </label>
        <label className={fieldClass} hidden={!usesMovementFilters}>
          Tipo de movimiento
          <select
            className={selectClass}
            name="movementType"
            value={fields.movementType}
            onChange={(event) => setDraft({ ...draft, movementType: event.currentTarget.value })}
            disabled={!usesMovementFilters}
            {...fieldErrorProps("movementType")}
          >
            <option value="">Todos los movimientos</option>
            {Object.entries(MOVEMENT_TYPE_LABEL).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </label>
        <label className={fieldClass} hidden={!usesMovementFilters}>
          Desde (UTC)
          <Input
            type="date" name="from" className="h-9" value={fields.from} disabled={!usesMovementFilters}
            onChange={(event) => setDraft({ ...draft, from: event.currentTarget.value })} {...fieldErrorProps("from")}
          />
        </label>
        <label className={fieldClass} hidden={!usesMovementFilters}>
          Hasta (UTC)
          <Input
            type="date" name="to" className="h-9" value={fields.to} disabled={!usesMovementFilters}
            onChange={(event) => setDraft({ ...draft, to: event.currentTarget.value })} {...fieldErrorProps("to")}
          />
        </label>
      </div>
      {error && <p id="report-error" role="alert" className="text-sm text-destructive">{error.message}</p>}
      <div className="flex flex-wrap gap-2">
        <Button ref={submitRef} type="submit" size="sm">Ver reporte</Button>
        {canClear && (
          <Button asChild size="sm" variant="ghost">
            <Link href={Routes.reports.path + "?report=" + report} onNavigate={clearFilters}>Limpiar filtros</Link>
          </Button>
        )}
      </div>
      <p role="status" className="text-sm text-muted-foreground empty:sr-only">
        {hasChanges && "Cambios sin aplicar. Usa «Ver reporte» para actualizar los resultados."}
      </p>
    </form>
  );
}
