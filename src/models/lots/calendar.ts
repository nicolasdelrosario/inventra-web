import { formatDate } from "@/lib/format";

const DAY_MS = 24 * 60 * 60 * 1000;

export function lotCalendarDay(date: Date) {
  return Math.floor(date.getTime() / DAY_MS);
}

export function lotDateOrderError({ manufactureDate, expirationDate }: {
  manufactureDate: Date | null;
  expirationDate: Date | null;
}) {
  if (manufactureDate && expirationDate && lotCalendarDay(expirationDate) < lotCalendarDay(manufactureDate)) {
    return "El vencimiento debe ser el mismo día de fabricación o posterior.";
  }
}

export function formatLotDate(date: Date | string | null) {
  return formatDate(date, { timeZone: "UTC" });
}

export function formatLotExpiration({ expirationDate, isExpired }: {
  expirationDate: Date | string | null;
  isExpired: boolean;
}) {
  const day = formatLotDate(expirationDate);
  if (!day) return "";
  return `${isExpired ? "Venció el" : "Vence el"} ${day}`;
}
