import assert from "node:assert/strict";
import test from "node:test";

import { PgDialect } from "drizzle-orm/pg-core";

import { writeAuditEvent } from "../src/models/audit/mvc/service";

const id = "123e4567-e89b-42d3-a456-426614174000";
const dialect = new PgDialect();

test("inserts allowlist-redacted snapshots through supplied transaction", async () => {
  let query: unknown;
  await writeAuditEvent({
    tx: { execute: async (value) => { query = value; return {}; } },
    companyId: id,
    actor: { type: "user", id },
    action: "update",
    entityType: "products",
    entityId: id,
    before: { id, name: "before-secret", isActive: true },
    after: { id, sku: "after-secret", salePriceCents: 42 },
  });

  const rendered = dialect.sqlToQuery(query as Parameters<typeof dialect.sqlToQuery>[0]);
  assert.match(rendered.sql, /INSERT INTO public\.audit_events/);
  assert.equal(JSON.stringify(rendered.params).includes("secret"), false);
  assert.ok(rendered.params.includes(JSON.stringify({ id, isActive: true })));
  assert.ok(rendered.params.includes(JSON.stringify({ id, salePriceCents: 42 })));
});

test("rejects invalid actor and action before writing", async () => {
  let writes = 0;
  const tx = { execute: async () => { writes++; return {}; } };
  const input = {
    tx, companyId: id, actor: { type: "user", id } as const,
    action: "create" as const, entityType: "products" as const,
    entityId: id, before: null, after: { id },
  };
  await assert.rejects(
    writeAuditEvent({ ...input, actor: { type: "system", id } as never }),
    /Invalid system actor/
  );
  await assert.rejects(
    writeAuditEvent({ ...input, action: "drop" as never }),
    /Invalid audit action/
  );
  assert.equal(writes, 0);
});

test("propagates transaction write errors for caller rollback", async () => {
  const failure = new Error("insert failed");
  await assert.rejects(writeAuditEvent({
    tx: { execute: async () => { throw failure; } },
    companyId: id,
    actor: { type: "system", id: null },
    action: "delete",
    entityType: "products",
    entityId: id,
    before: { id },
    after: null,
  }), failure);
});
