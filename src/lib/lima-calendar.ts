export const LIMA_TIME_ZONE = "America/Lima";

const limaDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: LIMA_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function limaCalendarDate(now = new Date()) {
  return new Date(`${limaDate.format(now)}T00:00:00.000Z`);
}
