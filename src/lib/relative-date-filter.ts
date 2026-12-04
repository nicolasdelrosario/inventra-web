import { limaCalendarDate } from "@/lib/lima-calendar";

const periodDays = { days: 1, weeks: 7, months: 30 } as const;
export type RelativeDateUnit = keyof typeof periodDays;

export function parseRelativeDateFilter(value: string | string[]) {
  if (typeof value !== "string") return null;
  const match = /^([+-]?\d+) (days|weeks|months)$/.exec(value);
  if (!match) return null;

  const amount = Number(match[1]);
  const unit = match[2] as RelativeDateUnit;
  return Number.isSafeInteger(amount) ? { amount, unit } : null;
}

export function getRelativeDateRange(value: string | string[], now = new Date()) {
  const relative = parseRelativeDateFilter(value);
  if (!relative) return null;

  const period = periodDays[relative.unit];
  const start = limaCalendarDate(now);
  start.setUTCDate(start.getUTCDate() + relative.amount * period);
  const end = new Date(start);
  end.setUTCDate(start.getUTCDate() + period);

  return start.getUTCFullYear() >= 1 && end.getUTCFullYear() <= 9999
    ? { start, end }
    : null;
}
