import { formatDate } from "@/lib/format";

const DAY_MS = 24 * 60 * 60 * 1000;
const limaDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Lima",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function currentLotCalendarDate(now = new Date()) {
  // Lot forms store the selected calendar date at UTC midnight.
  return new Date(`${limaDate.format(now)}T00:00:00.000Z`);
}

export function lotCalendarDay(date: Date) {
  return Math.floor(date.getTime() / DAY_MS);
}

export function formatLotDate(date: Date | null) {
  return formatDate(date, { timeZone: "UTC" });
}
