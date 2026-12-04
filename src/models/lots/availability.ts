import { and, gt, gte, isNull, lt, or, sql } from "drizzle-orm";

import { limaCalendarDate } from "@/lib/lima-calendar";
import { lots } from "@/server/db/schema";

export function lotExpirationFields() {
  return {
    expirationDate: lots.expirationDate,
    isExpired: sql<boolean>`coalesce(${lt(lots.expirationDate, limaCalendarDate())}, false)`,
  };
}

export function eligibleLotBalance() {
  return and(
    gt(lots.currentQuantity, 0),
    or(isNull(lots.expirationDate), gte(lots.expirationDate, limaCalendarDate()))
  );
}
