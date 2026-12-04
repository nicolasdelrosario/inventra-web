import { and, gt, gte, isNull, or } from "drizzle-orm";

import { lots } from "@/server/db/schema";

export function eligibleLotBalance() {
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Lima",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  const dayStart = new Date(`${today}T05:00:00.000Z`);

  return and(
    gt(lots.currentQuantity, 0),
    or(isNull(lots.expirationDate), gte(lots.expirationDate, dayStart))
  );
}
