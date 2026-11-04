import assert from "node:assert/strict";
import test from "node:test";

import { getVisibleAlertCount } from "../src/models/dashboard/alert-count";

test("dashboard counts reconciled alerts only when the role can read them", () => {
  const reconciledAlerts = [{ id: "alert-1" }, { id: "alert-2" }];

  assert.equal(getVisibleAlertCount(reconciledAlerts, true), 2);
  assert.equal(getVisibleAlertCount(reconciledAlerts, false), undefined);
});
