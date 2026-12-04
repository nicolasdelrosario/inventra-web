import { DEFAULT_LOCALE } from "@/core/constants";
import { LIMA_TIME_ZONE } from "@/lib/lima-calendar";

function isValidDate(value: unknown): value is Date {
  return value instanceof Date && !Number.isNaN(value.getTime());
}

function parseDate(value: Date | string | number): Date | null {
  const parsed = value instanceof Date ? value : new Date(value);
  return isValidDate(parsed) ? parsed : null;
}

export function formatDate(
  date: Date | string | number | null | undefined,
  opts?: Intl.DateTimeFormatOptions
): string {
  if (date == null) return "";

  const parsed = parseDate(date);
  if (!parsed) return "";

  return new Intl.DateTimeFormat(DEFAULT_LOCALE, {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: LIMA_TIME_ZONE,
    ...opts,
  }).format(parsed);
}

export function formatDateShort(
  date: Date | string | number | null | undefined
): string {
  return formatDate(date, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function formatDateTime(
  date: Date | string | number | null | undefined
): string {
  return formatDate(date, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatTime(
  date: Date | string | number | null | undefined
): string {
  return formatDate(date, {
    hour: "2-digit",
    minute: "2-digit",
  });
}
