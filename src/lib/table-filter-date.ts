export function parseTableFilterDate(value: string | number | undefined, calendarDate = false) {
  if (value === undefined || value === "") return undefined;
  const date = new Date(Number(value));
  if (Number.isNaN(date.getTime())) return undefined;
  if (!calendarDate) return date;

  const local = new Date(0);
  local.setFullYear(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
  local.setHours(0, 0, 0, 0);
  return local;
}

export function serializeTableFilterDate(date: Date | undefined, calendarDate = false) {
  if (!date || !calendarDate) return date?.getTime();

  const utc = new Date(0);
  utc.setUTCFullYear(date.getFullYear(), date.getMonth(), date.getDate());
  return utc.getTime();
}
