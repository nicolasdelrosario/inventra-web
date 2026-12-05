import assert from "node:assert/strict";
import test from "node:test";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { UserRole } from "../src/core/constants";
import { AuditEventItem } from "../src/models/audit/components/audit-event";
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
  assert.deepEqual(parseAuditFilters({ entity: "products", action: "update", record: ` ${record} `, from: "2026-11-03", to: "2026-11-04" }).data, {
    entity: "products", action: "update", record, from: "2026-11-03", to: "2026-11-04",
  });
  assert.ok(parseAuditFilters({ entity: "", action: "", record: " " }).success);
  for (const params of [{ record: "123" }, { record: [record, record] }, { entity: "warehouses" }, { action: "change" }]) {
    assert.equal(parseAuditFilters(params).success, false);
  }
});

test("audit filters accept one calendar bound and reject invalid or reversed dates", () => {
  assert.equal(parseAuditFilters({ from: "2024-02-29", to: "" }).data?.from, "2024-02-29");
  assert.equal(parseAuditFilters({ to: "2026-11-03" }).data?.to, "2026-11-03");
  assert.ok(parseAuditFilters({ from: "2026-11-03", to: "2026-11-03" }).success);
  for (const params of [
    { from: "0000-01-01" },
    { from: "2026-02-29" },
    { from: ["2026-11-03", "2026-11-03"] },
    { to: "2026-11-03T12:00:00Z" },
    { from: "2026-11-04", to: "2026-11-03" },
  ]) {
    assert.equal(parseAuditFilters(params).success, false);
  }
});

test("audit updates compare redacted differences before the full snapshots", () => {
  const entityId = "123e4567-e89b-42d3-a456-426614174000";
  const secondTag = "123e4567-e89b-42d3-a456-426614174001";
  const event = mapAuditEvent({
    id: "update-event", actor_type: "system", action: "update", entity_type: "products", entity_id: entityId,
    before_data: { minStock: 3, hasLots: true, categoryId: null, tagIds: [entityId, secondTag] },
    after_data: { minStock: 7, maxStock: 12, hasLots: true, categoryId: entityId, tagIds: [secondTag, entityId], name: "Valor privado" },
    created_at: "2026-12-04T12:00:00Z", record_available: true,
  });
  const html = renderToStaticMarkup(createElement(AuditEventItem, { event, role: UserRole.ADMIN }));
  assert.match(html, />Valores modificados</);
  const comparison = html.split("Ver valores registrados")[0]!;
  assert.doesNotMatch(comparison, /ID del registro/);
  assert.match(comparison, />Stock mínimo<.*?>3<.*?>7</);
  assert.match(comparison, />Stock máximo<.*?>Sin dato registrado<.*?>12</);
  assert.match(comparison, />Sin asignar</);
  assert.doesNotMatch(comparison, /Usa lotes|IDs de etiquetas/);
  assert.match(html, /Ver valores registrados.*Usa lotes/);
  assert.doesNotMatch(html, /Valor privado/);
});

test("a deleted record keeps its history link and redacted snapshot", () => {
  const entityId = "123e4567-e89b-42d3-a456-426614174000";
  const event = mapAuditEvent({
    id: "deleted-event", actor_type: "system", action: "delete", entity_type: "products", entity_id: entityId,
    before_data: { minStock: 3 }, after_data: null, created_at: "2026-12-04T12:00:00Z", record_available: false,
  });
  const render = (showRecordHistory: boolean) => renderToStaticMarkup(
    createElement(AuditEventItem, { event, role: UserRole.ADMIN, showRecordHistory })
  );
  const html = render(true);
  assert.ok(html.includes(`href="/dashboard/auditoria?entity=products&amp;record=${entityId}"`));
  assert.match(html, />Antes<.*?>Stock mínimo<.*?>3</);
  assert.doesNotMatch(html, /Abrir producto|Valores modificados/);
  assert.doesNotMatch(render(false), /Historial del registro/);
});
