import { formatDate } from "@/lib/format";

const DAY_MS = 24 * 60 * 60 * 1000;

export function lotCalendarDay(date: Date) {
  return Math.floor(date.getTime() / DAY_MS);
}

export function formatLotDate(date: Date | null) {
  return formatDate(date, { timeZone: "UTC" });
}
