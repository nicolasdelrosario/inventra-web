import { and, gt, gte, isNull, or } from "drizzle-orm";

import { limaCalendarDate } from "@/lib/lima-calendar";
import { lots } from "@/server/db/schema";

export function eligibleLotBalance() {
  return and(
    gt(lots.currentQuantity, 0),
    or(isNull(lots.expirationDate), gte(lots.expirationDate, limaCalendarDate()))
  );
}
