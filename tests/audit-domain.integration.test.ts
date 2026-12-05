import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import test from "node:test";

const databaseUrl = process.env.TEST_AUDIT_DOMAIN_DATABASE_URL;

test("company and membership audits use actor and transaction with authorized tenant reads", {
  skip: !databaseUrl ? "Set TEST_AUDIT_DOMAIN_DATABASE_URL to a disposable loopback PostgreSQL database named audit_domain_test" : false,
}, async () => {
  const url = new URL(databaseUrl!);
  assert.ok(["127.0.0.1", "localhost", "::1"].includes(url.hostname));
  assert.equal(url.pathname, "/audit_domain_test");
  assert.equal(process.env.INTEGRATION_ALLOW_SCHEMA_RESET, "1");
  Object.assign(process.env, { NODE_ENV: "test", DATABASE_URL: databaseUrl, JWT_SECRET: "audit-domain-test-only-secret", NEXT_PUBLIC_API_URL: "http://localhost:3000" });
  const { Client } = await import("pg");
  const client = new Client({ connectionString: databaseUrl });
  await client.connect();
  let appDb: (typeof import("../src/server/db"))["db"] | undefined;
  const marker = randomUUID();
  try {
    assert.equal((await client.query("select count(*)::int count from information_schema.tables where table_schema='public' and table_type='BASE TABLE'")).rows[0].count, 0);
    const schemaSql = execFileSync("./node_modules/.bin/drizzle-kit", ["export", "--dialect", "postgresql", "--schema", "./src/server/db/schema.ts"], { encoding: "utf8", env: process.env });
    await client.query(schemaSql);
    const [{ db }, schema, { CompaniesService }, { MembershipsService }, { UserRole }, { getAuditEvents }] = await Promise.all([
      import("../src/server/db"), import("../src/server/db/schema"), import("../src/models/companies/mvc/service"), import("../src/models/memberships/mvc/service"), import("../src/core/constants"), import("../src/models/audit/queries"),
    ]);
    appDb = db;
    const [actor] = await db.insert(schema.users).values({ name: marker, paternalLastName: "Test", maternalLastName: "Actor", email: `${marker}@test.invalid`, password: "not-authenticatable" }).returning();
    assert.ok(actor);
    const company = await CompaniesService.create(actor.id, { name: marker, country: "PE" });
    const initial = (await client.query("select actor_type, actor_id, action, entity_type, entity_id, before_data, after_data, created_at from audit_events where company_id=$1 order by created_at,id", [company.id])).rows;
    assert.equal(initial.length, 2);
    assert.deepEqual(initial.map(({ actor_type, actor_id, action, entity_type, entity_id, before_data }) => ({ actor_type, actor_id, action, entity_type, entity_id, before_data })).sort((a, b) => a.entity_type.localeCompare(b.entity_type)), [
      { actor_type: "user", actor_id: actor.id, action: "create", entity_type: "companies", entity_id: company.id, before_data: null },
      { actor_type: "user", actor_id: actor.id, action: "create", entity_type: "memberships", entity_id: initial.find((event) => event.entity_type === "memberships")!.entity_id, before_data: null },
    ]);
    assert.ok(initial.every((event) => event.created_at instanceof Date));
    assert.ok(initial.every((event) => event.actor_type === "user" && event.actor_id === actor.id && event.after_data !== null));
    for (const role of [UserRole.VIEWER, UserRole.CLERK, UserRole.MANAGER]) {
      await assert.rejects(getAuditEvents(role, company.id), /No autorizado/);
    }
    const events = await getAuditEvents(UserRole.ADMIN, company.id);
    assert.equal(events.rows.length, 2);
    assert.deepEqual((await client.query("select count(*)::int count from audit_events where company_id <> $1", [company.id])).rows[0].count, 0);
    const foreignCompany = await CompaniesService.create(actor.id, { name: `${marker}-foreign`, country: "PE" });
    assert.equal((await getAuditEvents(UserRole.ADMIN, company.id)).rows.length, 2, "admin query remains tenant-scoped");
    assert.equal((await getAuditEvents(UserRole.SUPER_ADMIN, foreignCompany.id)).rows.length, 2);
    await CompaniesService.update(company.id, { name: `${marker}-updated` }, actor.id);
    const companyUpdate = (await client.query("select actor_type, actor_id, before_data, after_data from audit_events where company_id=$1 and entity_type='companies' and action='update'", [company.id])).rows[0];
    assert.equal(companyUpdate.actor_type, "user");
    assert.equal(companyUpdate.actor_id, actor.id);
    assert.equal(companyUpdate.before_data.isActive, true);
    assert.equal(companyUpdate.after_data.isActive, true);
    assert.deepEqual(companyUpdate.after_data.changedFields, ["name"]);
    assert.equal(JSON.stringify(companyUpdate).includes(`${marker}-updated`), false);
    await CompaniesService.update(company.id, { name: `${marker}-updated` }, actor.id);
    const unchangedCompany = (await client.query("select after_data from audit_events where company_id=$1 and entity_type='companies' and action='update' order by created_at desc limit 1", [company.id])).rows[0];
    assert.deepEqual(unchangedCompany.after_data.changedFields, []);

    const adminActor = { userId: actor.id, sessionVersion: actor.sessionVersion };
    const member = await MembershipsService.create({
      name: "Membership secret name", paternalLastName: "Test", maternalLastName: "Member",
      avatar: null, email: `${marker}-member@test.invalid`, password: `Password-${marker}`, isActive: true, role: UserRole.VIEWER,
    }, company.id, adminActor);
    assert.equal(JSON.stringify(member).includes(`Password-${marker}`), false);
    const [memberRow] = await db.select().from(schema.memberships).where((await import("drizzle-orm")).eq(schema.memberships.userId, member.id));
    assert.ok(memberRow);
    const auditCountAfterCreate = (await client.query("select count(*)::int count from audit_events where entity_id=$1", [memberRow.id])).rows[0].count;
    assert.equal(auditCountAfterCreate, 1);
    await assert.rejects(MembershipsService.create({
      name: "Denied Member", paternalLastName: "Test", maternalLastName: "Member",
      avatar: null, email: `${marker}-denied@test.invalid`, password: `Denied-${marker}`, isActive: true, role: UserRole.VIEWER,
    }, company.id, { userId: member.id, sessionVersion: 0 }), /permiso/);
    assert.equal((await client.query("select count(*)::int count from audit_events where entity_id=$1", [memberRow.id])).rows[0].count, 1);
    await MembershipsService.update(company.id, member.id, { isActive: false }, adminActor);
    await MembershipsService.delete(company.id, member.id, adminActor);
    const memberEvents = (await client.query("select actor_type, actor_id, action, entity_type, entity_id, before_data, after_data, created_at from audit_events where entity_id=$1 order by created_at,id", [memberRow.id])).rows;
    assert.deepEqual(memberEvents.map((event) => [event.actor_type, event.actor_id, event.action, event.entity_type]), [
      ["user", actor.id, "create", "memberships"], ["user", actor.id, "update", "memberships"], ["user", actor.id, "delete", "memberships"],
    ]);
    assert.ok(memberEvents.every((event) => event.created_at instanceof Date));
    assert.ok(memberEvents[0].before_data === null && memberEvents[0].after_data !== null);
    assert.ok(memberEvents[1].before_data !== null && memberEvents[1].after_data !== null);
    assert.ok(memberEvents[2].before_data !== null && memberEvents[2].after_data === null);
    assert.equal(JSON.stringify(memberEvents).includes(`Password-${marker}`), false);
    const responseEvents = await getAuditEvents(UserRole.ADMIN, company.id);
    assert.equal(JSON.stringify(responseEvents).includes(`Password-${marker}`), false);
    assert.equal(JSON.stringify(responseEvents).includes("Membership secret name"), false);
    const oldEventId = randomUUID();
    await client.query("insert into audit_events (id, company_id, actor_type, actor_id, action, entity_type, entity_id, after_data, created_at) values ($1,$2,'user',$3,'create','companies',$2,'{}'::jsonb,'2000-01-01T00:00:00Z')", [oldEventId, company.id, actor.id]);
    assert.ok((await getAuditEvents(UserRole.ADMIN, company.id)).rows.some((event) => event.id === oldEventId), "old audit rows remain queryable without implicit retention cutoff");

    const createMember = (name: string, companyId: string, role: Parameters<typeof MembershipsService.create>[0]["role"] = UserRole.VIEWER) =>
      MembershipsService.create({
        name, paternalLastName: "Test", maternalLastName: "Bulk", avatar: null,
        email: `${marker}-${name}@test.invalid`, password: `Password-${marker}`, isActive: true, role,
      }, companyId, adminActor);
    const first = await createMember("first", company.id);
    const second = await createMember("second", company.id);
    const backup = await createMember("backup", foreignCompany.id, UserRole.SUPER_ADMIN);
    await db.insert(schema.memberships).values({ companyId: foreignCompany.id, userId: first.id, role: UserRole.VIEWER });
    const selected = [first.id, second.id];
    const selectedMemberships = () => client.query(
      "select id from memberships where company_id=$1 and user_id=any($2::uuid[])",
      [company.id, selected]
    );
    await assert.rejects(MembershipsService.deleteMany(company.id, [first.id, backup.id], adminActor), /ya no están disponibles/);
    assert.equal((await selectedMemberships()).rowCount, 2);

    const concurrentMember = await createMember("concurrent", foreignCompany.id);
    await assert.rejects(
      MembershipsService.deleteMany(foreignCompany.id, [actor.id, backup.id, concurrentMember.id], adminActor),
      /administrador activo/
    );
    assert.equal((await client.query("select count(*)::int count from memberships where company_id=$1", [foreignCompany.id])).rows[0].count, 4);
    const attempts = await Promise.allSettled([
      MembershipsService.deleteMany(foreignCompany.id, [backup.id, concurrentMember.id], adminActor),
      MembershipsService.deleteMany(foreignCompany.id, [actor.id, concurrentMember.id], { userId: backup.id, sessionVersion: 0 }),
    ]);
    assert.equal(attempts.filter(({ status }) => status === "fulfilled").length, 1);
    const refused = attempts.find(({ status }) => status === "rejected");
    assert.ok(refused?.status === "rejected" && /Sesión o membresía no vigente/.test(String(refused.reason)));
    const survivor = attempts[0].status === "fulfilled" ? actor.id : backup.id;
    assert.deepEqual(
      (await client.query("select user_id from memberships where company_id=$1 and role in ('admin','super_admin')", [foreignCompany.id])).rows,
      [{ user_id: survivor }]
    );

    await client.query(`CREATE FUNCTION reject_domain_audit() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'audit unavailable'; END $$`);
    await client.query("CREATE TRIGGER reject_domain_audit BEFORE INSERT ON audit_events FOR EACH ROW EXECUTE FUNCTION reject_domain_audit()");
    await assert.rejects(CompaniesService.update(company.id, { name: `${marker}-must-rollback` }, actor.id), (error) => String((error as Error).cause).includes("audit unavailable"));
    assert.equal((await client.query("select name from companies where id=$1", [company.id])).rows[0].name, `${marker}-updated`);
    await assert.rejects(
      MembershipsService.deleteMany(company.id, selected, adminActor),
      (error) => String((error as Error).cause).includes("audit unavailable")
    );
    assert.equal((await selectedMemberships()).rowCount, 2);
    await client.query("DROP TRIGGER reject_domain_audit ON audit_events");
    await client.query("DROP FUNCTION reject_domain_audit()");

    await MembershipsService.deleteMany(company.id, [first.id, first.id.toUpperCase(), second.id], adminActor);
    assert.equal((await selectedMemberships()).rowCount, 0);
    assert.equal((await client.query("select id from users where id=any($1::uuid[])", [selected])).rowCount, 2);
    assert.equal((await client.query("select id from memberships where user_id=$1 and company_id=$2", [first.id, foreignCompany.id])).rowCount, 1);
    const bulkAudits = await client.query(
      "select actor_id, before_data->>'userId' user_id, after_data from audit_events where company_id=$1 and entity_type='memberships' and action='delete' and before_data->>'userId'=any($2::text[]) order by user_id",
      [company.id, selected]
    );
    assert.deepEqual(bulkAudits.rows, [...selected].sort().map(userId => ({ actor_id: actor.id, user_id: userId, after_data: null })));
  } finally {
    if (appDb) {
      await client.query("DROP TRIGGER IF EXISTS reject_domain_audit ON audit_events");
      await client.query("DROP FUNCTION IF EXISTS reject_domain_audit()");
      await client.query("delete from audit_events where company_id in (select id from companies where name like $1)", [`${marker}%`]);
      await client.query("delete from memberships where company_id in (select id from companies where name like $1)", [`${marker}%`]);
      await client.query("delete from companies where name like $1", [`${marker}%`]);
      await client.query("delete from users where email like $1", [`${marker}%`]);
      await appDb.$client.end();
    }
    await client.end();
  }
});
