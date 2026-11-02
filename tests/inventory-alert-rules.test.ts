import assert from "node:assert/strict";
import test from "node:test";

import { UserRole } from "../src/core/constants";
import { Permission } from "../src/lib/rbac/permissions";
import { hasPermission } from "../src/lib/rbac/roles";
import {
  getLotAlertType,
  isStockLow,
} from "../src/models/inventory-alerts/alert-rules";

test("stock threshold is strict and supports a zero balance", () => {
  assert.equal(isStockLow(4, 5), true);
  assert.equal(isStockLow(5, 5), false);
  assert.equal(isStockLow(0, 1), true);
});

test("lot expiry window uses UTC calendar days and includes day 30", () => {
  const now = new Date("2026-11-01T18:00:00.000Z");
  assert.equal(getLotAlertType(null, now), null);
  assert.equal(
    getLotAlertType(new Date("2026-10-31T00:00:00.000Z"), now),
    "lot_expired"
  );
  assert.equal(
    getLotAlertType(new Date("2026-11-01T23:59:00.000Z"), now),
    "lot_expiring"
  );
  assert.equal(
    getLotAlertType(new Date("2026-12-01T00:00:00.000Z"), now),
    "lot_expiring"
  );
  assert.equal(
    getLotAlertType(new Date("2026-12-02T00:00:00.000Z"), now),
    null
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
