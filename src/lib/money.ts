import { CENTS_PER_SOL, PEN_CURRENCY, PEN_LOCALE } from "@/core/constants";

function isValidNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

export function solesToCents(value: number | string): number {
  if (typeof value === "string") {
    const normalized = value.replace(/\s/g, "").replace(",", ".");
    const parsed = Number(normalized);

    if (!Number.isFinite(parsed)) return 0;
    return Math.round(parsed * CENTS_PER_SOL);
  }

  if (!Number.isFinite(value)) return 0;
  return Math.round(value * CENTS_PER_SOL);
}

export function centsToSoles(valueInCents: number): number {
  if (!Number.isFinite(valueInCents)) return 0;
  return valueInCents / CENTS_PER_SOL;
}

export function formatSoles(
  valueInSoles: number,
  options?: { withSymbol?: boolean }
): string {
  const { withSymbol = true } = options ?? {};
  const safeValue = isValidNumber(valueInSoles) ? valueInSoles : 0;

  if (withSymbol) {
    return new Intl.NumberFormat(PEN_LOCALE, {
      style: "currency",
      currency: PEN_CURRENCY,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(safeValue);
  }

  return new Intl.NumberFormat(PEN_LOCALE, {
    style: "decimal",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safeValue);
}

export function formatSolesFromCents(
  valueInCents: number,
  options?: { withSymbol?: boolean }
): string {
  return formatSoles(centsToSoles(valueInCents), options);
}

export function parseSoles(value: string): number {
  const normalized = value.replace(/\s/g, "").replace(",", ".");
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function ensureCents(value: unknown): number {
  return isValidNumber(value) ? Math.round(value) : 0;
}
