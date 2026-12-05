import assert from "node:assert/strict";
import test from "node:test";

import {
  getMovementWarehouseConflict,
  getWarehouseSelectionIssue,
  getWarehouseSelectionRejection,
} from "../src/models/warehouses/movement-conflict";

test("an unavailable warehouse is tied to the submitted field and selection", () => {
  const error = getMovementWarehouseConflict({ value: { code: "MOVEMENT_WAREHOUSE_DESTINATION_UNAVAILABLE" } });
  const rejection = getWarehouseSelectionRejection(error, "origin", "retired");
  assert.deepEqual(rejection, { role: "destination", warehouseId: "retired", kind: "unavailable" });
  const stale = [{ id: "retired", isActive: true }, { id: "replacement", isActive: true }];
  assert.equal(getWarehouseSelectionIssue("destination", "retired", stale, rejection)?.kind, "unavailable");
  assert.equal(getWarehouseSelectionIssue("destination", "replacement", stale, rejection), undefined);
  const originError = getMovementWarehouseConflict({ value: { code: "MOVEMENT_WAREHOUSE_ORIGIN_UNAVAILABLE" } });
  assert.deepEqual(getWarehouseSelectionRejection(originError, "origin", "destination"), { role: "origin", warehouseId: "origin", kind: "unavailable" });
  assert.equal(getMovementWarehouseConflict({ value: { code: "UNRECOGNIZED" } }), undefined);
});

test("an inactive origin stays selectable and an unloaded list does not imply removal", () => {
  const warehouse = { id: "inactive", isActive: false };
  assert.equal(getWarehouseSelectionIssue("origin", warehouse.id, [warehouse]), undefined);
  assert.equal(getWarehouseSelectionIssue("destination", warehouse.id, [warehouse])?.kind, "inactive");
  assert.equal(getWarehouseSelectionIssue("origin", "pending"), undefined);
  assert.equal(getWarehouseSelectionIssue("origin", "pending", null), undefined);
  assert.equal(getWarehouseSelectionIssue("origin", "not-in-the-list", [])?.kind, "unavailable");
  const error = getMovementWarehouseConflict({ value: { code: "INACTIVE_WAREHOUSE_DESTINATION" } });
  assert.equal(getWarehouseSelectionRejection(error, "origin", "destination")?.kind, "inactive");
});
