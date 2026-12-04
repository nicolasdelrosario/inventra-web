import { formatDate } from "@/lib/format";

export function parseTableFilterDate(value: string | number | undefined) {
  if (value === undefined || value === "") return undefined;
  const date = new Date(Number(value));
  if (Number.isNaN(date.getTime())) return undefined;
  const local = new Date(0);
  local.setFullYear(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
  local.setHours(0, 0, 0, 0);
  return local;
}

export function serializeTableFilterDate(date: Date | undefined) {
  if (!date) return undefined;

  const utc = new Date(0);
  utc.setUTCFullYear(date.getFullYear(), date.getMonth(), date.getDate());
  return utc.getTime();
}

export function formatTableFilterDate(date: Date | undefined) {
  return formatDate(serializeTableFilterDate(date), { timeZone: "UTC" });
}
