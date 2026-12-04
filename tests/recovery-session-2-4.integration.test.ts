import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import test from "node:test";

import { UserRole } from "../src/core/constants";

const databaseUrl = process.env.RECOVERY_SESSION_DATABASE_URL;
const RECOVERY_BASELINE_COMMIT =
  "8af3c9afd8020ffb60337a00eafa2aa484c5bac2";

test(
  "recovery 2.4 applies session migration and preserves account/workspace boundaries",
  {
    skip:
      process.env.RECOVERY_SESSION_ALLOW_DISPOSABLE_DB !== "1" || !databaseUrl
        ? "Set explicit disposable PostgreSQL recovery-session guards"
        : false,
    timeout: 120_000,
  },
  async () => {
    const target = new URL(databaseUrl!);
    assert.ok(["127.0.0.1", "localhost", "::1"].includes(target.hostname));
    assert.match(target.pathname, /^\/recovery_session_[0-9a-f]{12}$/);

    const schemaTemp = join(
      process.cwd(),
      "src/server/db",
      `.schema-baseline-${process.pid}-${Date.now()}.ts`
    );
    const schema = execFileSync(
      "git",
      ["show", `${RECOVERY_BASELINE_COMMIT}:src/server/db/schema.ts`],
      { encoding: "utf8" }
    );
    await writeFile(schemaTemp, schema, { flag: "wx" });

    const { Client } = await import("pg");
    const client = new Client({ connectionString: databaseUrl });
    let closeDatabase: (() => Promise<void>) | undefined;
    try {
      await client.connect();
      const existing = await client.query(
        "select table_name from information_schema.tables where table_schema='public' and table_type='BASE TABLE'"
      );
      assert.equal(existing.rowCount, 0, "Refusing to modify a non-empty database");

      Object.assign(process.env, {
        NODE_ENV: "test",
        DATABASE_URL: databaseUrl,
        JWT_SECRET: "recovery-session-disposable-only-secret",
        COOKIE_SECURE: "false",
        NEXT_PUBLIC_API_URL: "http://localhost:3000",
        TRUSTED_PROXY_IP_HEADER: "x-recovery-test-ip",
      });

      const baselineSql = execFileSync(
        "./node_modules/.bin/drizzle-kit",
        ["export", "--dialect", "postgresql", "--schema", schemaTemp],
        { encoding: "utf8", env: process.env }
      );
      await client.query(baselineSql);

      // This pinned pre-recovery baseline has session_version; drop it to exercise the actual migration path.
      await client.query("ALTER TABLE public.users DROP COLUMN session_version");
      await client.query(
        await readFile("db/migrations/20261030_session_version.sql", "utf8")
      );
      await client.query(
        await readFile("db/migrations/20261102_password_recovery_rate_events.sql", "utf8")
      );
      const migrationChecks = await client.query(`
        select
          (select count(*) from information_schema.columns where table_schema='public' and table_name='users' and column_name='session_version' and data_type='integer' and is_nullable='NO') as session_version,
          (select count(*) from information_schema.tables where table_schema='public' and table_name='password_recovery_rate_events') as rate_events
      `);
      assert.equal(migrationChecks.rows[0].session_version, "1");
      assert.equal(migrationChecks.rows[0].rate_events, "1");

      // The current session resolver and password reset consult demo spaces.
      await client.query(
        await readFile("db/migrations/20261113_demo_spaces.sql", "utf8")
      );

      const [
        { db },
        { users, companies, memberships },
        { Elysia },
        { authController },
        { productsController },
        { resolveSession },
        { verifyToken },
      ] = await Promise.all([
        import("../src/server/db/index"),
        import("../src/server/db/schema"),
        import("elysia"),
        import("../src/models/auth/mvc/controller"),
        import("../src/models/products/mvc/controller"),
        import("../src/server/auth/session"),
        import("../src/lib/jwt"),
      ]);
      closeDatabase = () => db.$client.end();
      const app = new Elysia({ prefix: "/api/v1" })
        .use(authController)
        .use(productsController);
      const request = (path: string, init?: RequestInit) =>
        app.handle(new Request(`http://localhost/api/v1${path}`, init));
      const email = `recovery-${process.pid}@example.test`;
      const password = "Recovery-2.4-password";
      const [user] = await db
        .insert(users)
        .values({
          name: "Recovery",
          paternalLastName: "Session",
          maternalLastName: "Test",
          email,
          password: await (await import("bcryptjs")).default.hash(password, 4),
        })
        .returning();
      assert.ok(user);

      const login = async (secret: string) => {
        const response = await request("/auth/login", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ email, password: secret }),
        });
        assert.equal(response.status, 200);
        return response.headers.get("set-cookie")!.split(";")[0]!;
      };
      let cookie = await login(password);
      assert.equal((await request("/auth/me", { headers: { cookie } })).status, 200);
      const myCompanies = await request("/auth/my-companies", { headers: { cookie } });
      assert.equal(myCompanies.status, 200);
      assert.deepEqual(await myCompanies.json(), []);
      assert.equal((await request("/products", { headers: { cookie } })).status, 403);

      const [company] = await db
        .insert(companies)
        .values({ name: `Recovery workspace ${process.pid}`, country: "PE" })
        .returning();
      assert.ok(company);
      await db.insert(memberships).values({
        userId: user.id,
        companyId: company.id,
        role: UserRole.ADMIN,
      });
      cookie = await login(password);
      assert.equal((await request("/products", { headers: { cookie } })).status, 200);

      await db
        .update(companies)
        .set({ isActive: false })
        .where((await import("drizzle-orm")).eq(companies.id, company.id));
      const inactiveCompanyPayload = await verifyToken(cookie.slice("session=".length));
      assert.ok(inactiveCompanyPayload);
      const inactiveCompanySession = await resolveSession(inactiveCompanyPayload);
      assert.ok(inactiveCompanySession);
      assert.equal(inactiveCompanySession.companyId, undefined);
      assert.equal((await request("/products", { headers: { cookie } })).status, 403);
      await db
        .update(companies)
        .set({ isActive: true })
        .where((await import("drizzle-orm")).eq(companies.id, company.id));
      cookie = await login(password);

      await db
        .update(memberships)
        .set({ isActive: false })
        .where((await import("drizzle-orm")).eq(memberships.userId, user.id));
      const sessionBeforeReset = await verifyToken(cookie.slice("session=".length));
      assert.ok(sessionBeforeReset);
      const membershipRevoked = await resolveSession(sessionBeforeReset);
      assert.ok(membershipRevoked);
      assert.equal(membershipRevoked.companyId, undefined);
      assert.equal((await request("/products", { headers: { cookie } })).status, 403);
      assert.equal((await request("/auth/me", { headers: { cookie } })).status, 200);

      await db
        .update(memberships)
        .set({ isActive: true })
        .where((await import("drizzle-orm")).eq(memberships.userId, user.id));
      cookie = await login(password);
      const oldPayload = await verifyToken(cookie.slice("session=".length));
      assert.ok(oldPayload);
      assert.equal(typeof oldPayload.sessionVersion, "number");
      const priorSessionVersion = oldPayload.sessionVersion as number;
      assert.equal((await request("/products", { headers: { cookie } })).status, 200);

      const token = randomBytes(32).toString("hex");
      await db
        .update(users)
        .set({
          resetPasswordToken: createHash("sha256").update(token).digest("hex"),
          resetPasswordExpires: new Date(Date.now() + 60_000),
        })
        .where((await import("drizzle-orm")).eq(users.id, user.id));
      const reset = await request("/auth/reset-password", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-recovery-test-ip": "127.0.0.1",
        },
        body: JSON.stringify({ token, password: "Recovery-2.4-new-password" }),
      });
      assert.equal(reset.status, 200);
      const [afterReset] = await db
        .select({ sessionVersion: users.sessionVersion })
        .from(users)
        .where((await import("drizzle-orm")).eq(users.id, user.id));
      assert.ok(afterReset);
      assert.equal(afterReset.sessionVersion, priorSessionVersion + 1);
      assert.equal((await request("/auth/me", { headers: { cookie } })).status, 401);
      assert.equal(await resolveSession(oldPayload), null);

      const newCookie = await login("Recovery-2.4-new-password");
      assert.equal((await request("/auth/me", { headers: { cookie: newCookie } })).status, 200);
      assert.equal((await request("/products", { headers: { cookie: newCookie } })).status, 200);
    } finally {
      await closeDatabase?.().catch(() => undefined);
      await client.end().catch(() => undefined);
      await rm(schemaTemp, { force: true });
    }
  }
);
