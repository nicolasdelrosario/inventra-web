import { CENTS_PER_SOL, PEN_CURRENCY, PEN_LOCALE } from "@/core/constants";

export const SOLES_AMOUNT_PATTERN = /^(?:\d+(?:[.,]\d{1,2})?|[.,]\d{1,2})$/;

const fractionDigits = { minimumFractionDigits: 2, maximumFractionDigits: 2 };
const solesWithSymbol = new Intl.NumberFormat(PEN_LOCALE, {
  ...fractionDigits,
  style: "currency",
  currency: PEN_CURRENCY,
});
const solesWithoutSymbol = new Intl.NumberFormat(PEN_LOCALE, fractionDigits);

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

  return (withSymbol ? solesWithSymbol : solesWithoutSymbol).format(safeValue);
}

export function formatSolesFromCents(
  valueInCents: number | string | bigint,
  { withSymbol = true }: { withSymbol?: boolean } = {}
): string {
  if (typeof valueInCents === "number" && !Number.isSafeInteger(valueInCents)) {
    return formatSoles(centsToSoles(valueInCents), { withSymbol });
  }

  const cents = BigInt(valueInCents);
  const divisor = BigInt(CENTS_PER_SOL);
  const whole = cents / divisor;
  const remainder = cents % divisor;
  const fraction = (remainder < 0 ? -remainder : remainder).toString().padStart(2, "0");
  const signedWhole = whole === BigInt(0) && cents < 0 ? -0 : whole;
  const formatter = withSymbol ? solesWithSymbol : solesWithoutSymbol;

  return formatter.formatToParts(signedWhole)
    .map((part) => part.type === "fraction" ? fraction : part.value)
    .join("");
}

export function parseSoles(value: string): number {
  const normalized = value.replace(/\s/g, "").replace(",", ".");
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function ensureCents(value: unknown): number {
  return isValidNumber(value) ? Math.round(value) : 0;
}
