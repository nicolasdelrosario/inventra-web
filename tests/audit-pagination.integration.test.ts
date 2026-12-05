import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import test from "node:test";

const databaseUrl = process.env.TEST_AUDIT_PAGINATION_DATABASE_URL;

test("audit keyset pagination preserves microsecond ties and isolates tenant and role", {
  skip: !databaseUrl ? "Set TEST_AUDIT_PAGINATION_DATABASE_URL to an empty disposable loopback PostgreSQL database named audit_pagination_test" : false,
}, async () => {
  const url = new URL(databaseUrl!);
  assert.ok(["127.0.0.1", "localhost", "::1"].includes(url.hostname));
  assert.equal(url.pathname, "/audit_pagination_test");
  assert.equal(process.env.INTEGRATION_ALLOW_SCHEMA_RESET, "1");
  Object.assign(process.env, { NODE_ENV: "test", DATABASE_URL: databaseUrl, JWT_SECRET: "audit-pagination-test-only-secret", NEXT_PUBLIC_API_URL: "http://localhost:3000" });

  const { Client } = await import("pg");
  const client = new Client({ connectionString: databaseUrl });
  await client.connect();
  let appDb: (typeof import("../src/server/db"))["db"] | undefined;
  try {
    assert.equal((await client.query("select count(*)::int count from information_schema.tables where table_schema='public' and table_type='BASE TABLE'")).rows[0].count, 0);
    const schemaSql = execFileSync("./node_modules/.bin/drizzle-kit", ["export", "--dialect", "postgresql", "--schema", "./src/server/db/schema.ts"], { encoding: "utf8", env: process.env });
    await client.query(schemaSql);
    const [{ db }, schema, { UserRole }, { getAuditEvents }] = await Promise.all([
      import("../src/server/db"), import("../src/server/db/schema"), import("../src/core/constants"), import("../src/models/audit/queries"),
    ]);
    appDb = db;
    const [company] = await db.insert(schema.companies).values({ name: "audit-pagination-main", country: "PE" }).returning();
    const [foreignCompany] = await db.insert(schema.companies).values({ name: "audit-pagination-foreign", country: "PE" }).returning();
    assert.ok(company && foreignCompany);

    const expected: string[] = [];
    for (let index = 0; index < 120; index++) {
      const uuid = `00000000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`;
      const micros = String(Math.floor(index / 3)).padStart(6, "0");
      const timestamp = `2026-11-02T12:00:00.${micros}Z`;
      expected.push(uuid);
      await client.query(
        "insert into audit_events (id, company_id, actor_type, actor_id, action, entity_type, entity_id, after_data, created_at) values ($1::uuid, $2::uuid, 'system', null, 'create', 'products', $1::uuid, '{}'::jsonb, $3::timestamptz)",
        [uuid, company.id, timestamp],
      );
    }
    await client.query(
      "insert into audit_events (id, company_id, actor_type, actor_id, action, entity_type, entity_id, after_data, created_at) values ($1::uuid, $2::uuid, 'system', null, 'create', 'products', $1::uuid, '{}'::jsonb, $3::timestamptz)",
      ["ffffffff-ffff-4fff-8fff-ffffffffffff", foreignCompany.id, "2026-11-02T12:00:00.000000Z"],
    );

    await assert.rejects(getAuditEvents(UserRole.VIEWER, company.id), /No autorizado/);
    await assert.rejects(getAuditEvents(UserRole.ADMIN, company.id, "invalid-cursor"), /Cursor de auditoría inválido/);
    const pages = [];
    let cursor: string | undefined;
    do {
      const page = await getAuditEvents(UserRole.ADMIN, company.id, cursor);
      pages.push(page);
      cursor = page.hasNext ? page.lastCursor ?? undefined : undefined;
    } while (cursor);
    const actual = pages.flatMap((page) => page.rows.map((row) => row.id));
    const sortedExpected = expected.sort((left, right) => right.localeCompare(left));
    assert.deepEqual(actual, sortedExpected, "next navigation must not omit or duplicate rows, including exact timestamp ties");
    assert.equal(pages.length, 3);
    assert.equal(pages[0]!.rows.length, 50);
    assert.equal(pages[1]!.rows.length, 50);
    assert.equal(pages[2]!.rows.length, 20);
    assert.equal(pages[0]!.rows[0]!.createdAt.getTime(), pages[0]!.rows[1]!.createdAt.getTime(), "different microseconds in one millisecond remain in the same page order");

    const previous = await getAuditEvents(UserRole.ADMIN, company.id, pages[2]!.firstCursor!, "previous");
    assert.deepEqual(previous.rows.map((row) => row.id), pages[1]!.rows.map((row) => row.id), "previous navigation returns the immediately preceding page");
    const tenantRows = await getAuditEvents(UserRole.SUPER_ADMIN, company.id);
    assert.equal(tenantRows.rows.length, 50);
    assert.ok(tenantRows.rows.every((row) => !row.id.startsWith("ffffffff")));

    const [product, foreignProduct] = await db.insert(schema.products).values([
      { companyId: company.id, name: "audit-product", sku: "audit-product" },
      { companyId: foreignCompany.id, name: "foreign-audit-product", sku: "foreign-audit-product" },
    ]).returning();
    assert.ok(product && foreignProduct);
    const matching = await client.query<{ id: string }>(
      "insert into audit_events(company_id,actor_type,action,entity_type,entity_id,after_data,created_at) select $1, 'system', 'update', 'products', $2, '{\"hasLots\":true}', '2026-11-03T12:00:00.000042Z' from generate_series(1,55) returning id",
      [company.id, product.id]
    );
    await client.query(
      "insert into audit_events(company_id,actor_type,action,entity_type,entity_id,after_data,created_at) select $1, 'system', 'create', 'products', $2, '{}', '2026-11-03T13:00:00Z' from generate_series(1,60)",
      [company.id, product.id]
    );
    await client.query(
      "insert into audit_events(company_id,actor_type,action,entity_type,entity_id,after_data,created_at) values ($1,'system','update','memberships',$2,'{}','2026-11-03T13:00:00Z'), ($1,'system','update','products',$3,'{}','2026-11-03T13:00:00Z'), ($4,'system','update','products',$2,'{}','2026-11-03T13:00:00Z')",
      [company.id, product.id, foreignProduct.id, foreignCompany.id]
    );

    const dayBoundaries = await client.query<{ id: string }>(
      `insert into audit_events(company_id, actor_type, action, entity_type, entity_id, after_data, created_at)
       select $1, 'system', 'update', 'products', $2, '{}', stamp
       from unnest($3::timestamptz[]) as dates(stamp) returning id`,
      [company.id, product.id, [
        "2026-11-03T04:59:59.999999Z",
        "2026-11-03T05:00:00.000000Z",
        "2026-11-04T04:59:59.999999Z",
        "2026-11-04T05:00:00.000000Z",
      ]]
    );
    const [beforeDay, firstOfDay, lastOfDay, afterDay] = dayBoundaries.rows;
    assert.ok(beforeDay && firstOfDay && lastOfDay && afterDay);
    const filters = { entity: "products", action: "update", record: product.id, from: "2026-11-03", to: "2026-11-03" } as const;
    const filtered = await getAuditEvents(UserRole.ADMIN, company.id, undefined, "next", filters);
    assert.equal(filtered.rows.length, 50);
    assert.equal(filtered.hasNext, true);
    assert.equal(filtered.hasPrevious, false);
    assert.ok(filtered.rows.every((event) => event.recordAvailable && event.entityId === product.id));
    const filteredNext = await getAuditEvents(UserRole.ADMIN, company.id, filtered.lastCursor!, "next", filters);
    assert.equal(filteredNext.hasNext, false);
    assert.equal(filteredNext.hasPrevious, true);
    assert.deepEqual([...filtered.rows, ...filteredNext.rows].map(({ id }) => id), [
      lastOfDay.id, ...matching.rows.map(({ id }) => id).sort().reverse(), firstOfDay.id,
    ]);
    const filteredPrevious = await getAuditEvents(UserRole.ADMIN, company.id, filteredNext.firstCursor!, "previous", filters);
    assert.deepEqual(filteredPrevious.rows.map(({ id }) => id), filtered.rows.map(({ id }) => id));
    const foreignLink = await getAuditEvents(UserRole.ADMIN, company.id, undefined, "next", { ...filters, record: foreignProduct.id });
    assert.equal(foreignLink.rows.length, 1);
    assert.equal(foreignLink.rows[0]!.recordAvailable, false);

    const fromOnly = await getAuditEvents(UserRole.ADMIN, company.id, undefined, "next", { ...filters, to: undefined });
    assert.equal(fromOnly.rows[0]!.id, afterDay.id);
    const untilOnly = await getAuditEvents(UserRole.ADMIN, company.id, undefined, "next", { ...filters, from: undefined, to: "2026-11-02" });
    assert.deepEqual(untilOnly.rows.map(({ id }) => id), [beforeDay.id]);

    await client.query("delete from products where id=$1 and company_id=$2", [product.id, company.id]);
    assert.ok((await getAuditEvents(UserRole.ADMIN, company.id, undefined, "next", filters)).rows.every((event) => !event.recordAvailable));
  } finally {
    await appDb?.$client.end();
    await client.end();
  }
});
