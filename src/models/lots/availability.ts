import { and, gt, gte, isNull, or } from "drizzle-orm";

import { currentLotCalendarDate } from "@/models/lots/calendar";
import { lots } from "@/server/db/schema";

export function eligibleLotBalance() {
  return and(
    gt(lots.currentQuantity, 0),
    or(isNull(lots.expirationDate), gte(lots.expirationDate, currentLotCalendarDate()))
  );
}
