import assert from "node:assert/strict";
import test from "node:test";

import {
  formatAuditCursor,
  mapAuditEvent,
  parseAuditCursor,
  parseAuditFilters,
} from "../src/models/audit/queries";

test("audit read mapping redacts snapshot fields and preserves explicit actor", () => {
  const row = mapAuditEvent({
    id: "event-id", actor_type: "user", actor_id: "actor-id", action: "updated",
    entity_type: "companies", entity_id: "entity-id",
    before_data: { id: "123e4567-e89b-42d3-a456-426614174000", name: "private" },
    after_data: { isActive: true, token: "secret" }, created_at: "2026-11-02T00:00:00Z",
  });
  assert.equal(row.actorId, "actor-id");
  assert.deepEqual(row.beforeData, { id: "123e4567-e89b-42d3-a456-426614174000" });
  assert.deepEqual(row.afterData, { isActive: true });
  assert.equal(JSON.stringify(row).includes("secret"), false);
});

test("audit cursor validates exact microsecond timestamp and UUID boundary", () => {
  const timestamp = "2026-11-02T00:00:00.000123Z";
  const id = "123e4567-e89b-42d3-a456-426614174000";
  const cursor = formatAuditCursor(timestamp, id);
  assert.deepEqual(parseAuditCursor(cursor), { createdAt: timestamp, id });
  assert.notEqual(parseAuditCursor(formatAuditCursor("2026-11-02T00:00:00.000124Z", id))?.createdAt, timestamp);
  for (const invalid of ["0", "1.5", "2026-11-02T00:00:00.000Z~" + id, "2026-02-30T00:00:00.000123Z~" + id, timestamp + "~not-a-uuid", `${timestamp}~${id}~extra`, [cursor, cursor], undefined]) {
    assert.equal(parseAuditCursor(invalid), null);
  }
});

test("unknown action is generic, system actor stays explicit, and unknown entity fails closed", () => {
  const row = mapAuditEvent({
    id: "event-id", actor_type: "system", actor_id: null, action: "password leaked: secret",
    entity_type: "products", entity_id: "entity-id", before_data: null,
    after_data: { sku: "private-value" }, created_at: "2026-11-02T00:00:00Z",
  });
  assert.equal(row.actorType, "system");
  assert.equal(row.actorId, null);
  assert.equal(row.action, "change");
  assert.equal(JSON.stringify(row).includes("secret"), false);
  assert.throws(() => mapAuditEvent({ ...row, entity_type: "unknown" }));
});

test("only migration action values pass through unchanged", () => {
  for (const action of ["create", "update", "delete"]) {
    assert.equal(mapAuditEvent({
      id: "event-id", actor_type: "system", actor_id: null, action,
      entity_type: "products", entity_id: "entity-id", before_data: null,
      after_data: {}, created_at: "2026-11-02T00:00:00Z",
    }).action, action);
  }
});

test("audit filters validate exact record IDs and reject repeated or unknown values", () => {
  const record = "123e4567-e89b-42d3-a456-426614174000";
  assert.deepEqual(parseAuditFilters({ entity: "products", action: "update", record: ` ${record} ` }).data, {
    entity: "products", action: "update", record,
  });
  assert.ok(parseAuditFilters({ entity: "", action: "", record: " " }).success);
  for (const params of [{ record: "123" }, { record: [record, record] }, { entity: "warehouses" }, { action: "change" }]) {
    assert.equal(parseAuditFilters(params).success, false);
  }
});
