import assert from "node:assert/strict";
import test from "node:test";

import { UserRole } from "../src/core/constants";
import { limaCalendarDate } from "../src/lib/lima-calendar";
import { Permission } from "../src/lib/rbac/permissions";
import { hasPermission } from "../src/lib/rbac/roles";
import {
  getLotAlertType,
  isStockLow,
} from "../src/models/inventory-alerts/alert-rules";
import { lotCalendarDay } from "../src/models/lots/calendar";

test("stock threshold is strict and supports a zero balance", () => {
  assert.equal(isStockLow(4, 5), true);
  assert.equal(isStockLow(5, 5), false);
  assert.equal(isStockLow(0, 1), true);
});

test("lot expiry window uses Lima calendar days and includes day 30", () => {
  const today = lotCalendarDay(limaCalendarDate(new Date("2026-11-02T04:59:59.999Z")));
  assert.equal(getLotAlertType(null, today), null);
  assert.equal(
    getLotAlertType(new Date("2026-10-31T00:00:00.000Z"), today),
    "lot_expired"
  );
  assert.equal(
    getLotAlertType(new Date("2026-11-01T23:59:00.000Z"), today),
    "lot_expiring"
  );
  assert.equal(
    getLotAlertType(new Date("2026-12-01T00:00:00.000Z"), today),
    "lot_expiring"
  );
  assert.equal(
    getLotAlertType(new Date("2026-12-02T00:00:00.000Z"), today),
    null
  );
  assert.equal(
    getLotAlertType(
      new Date("2026-11-01T00:00:00.000Z"),
      lotCalendarDay(limaCalendarDate(new Date("2026-11-02T05:00:00.000Z")))
    ),
    "lot_expired"
  );
});

test("roles allowed to read alerts can access their personal notifications", () => {
  for (const role of [
    UserRole.ADMIN,
    UserRole.MANAGER,
    UserRole.CLERK,
    UserRole.VIEWER,
  ]) {
    assert.equal(hasPermission(role, Permission.READ_ALERT), true);
    assert.equal(hasPermission(role, Permission.READ_NOTIFICATIONS), true);
  }
});
