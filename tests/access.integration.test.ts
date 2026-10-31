import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import test from "node:test";

const databaseUrl = process.env.TEST_DATABASE_URL;

test(
  "access, memberships and reset integration",
  {
    skip: !databaseUrl
      ? "Set TEST_DATABASE_URL to run disposable PostgreSQL integration tests"
      : false,
  },
  async () => {
    const target = new URL(databaseUrl!);
    assert.ok(
      ["127.0.0.1", "localhost", "::1"].includes(target.hostname),
      "TEST_DATABASE_URL must use loopback"
    );
    assert.equal(
      target.pathname,
      "/access_test",
      "TEST_DATABASE_URL must target database access_test"
    );
    assert.equal(
      process.env.INTEGRATION_ALLOW_SCHEMA_RESET,
      "1",
      "Set INTEGRATION_ALLOW_SCHEMA_RESET=1 to bootstrap an empty disposable test database"
    );
    Object.assign(process.env, {
      NODE_ENV: "test",
      DATABASE_URL: databaseUrl,
      JWT_SECRET: "integration-test-secret-never-use-in-production",
      COOKIE_SECURE: "false",
      NEXT_PUBLIC_API_URL: "http://localhost:3000",
    });

    const { Client } = await import("pg");
    const client = new Client({ connectionString: databaseUrl });
    await client.connect();
    let integrationDb: { $client: { end: () => Promise<void> } } | undefined;
    try {
      const tables = await client.query(
        "select table_name from information_schema.tables where table_schema = 'public' and table_type = 'BASE TABLE'"
      );
      if (tables.rowCount === 0) {
        const schema = execFileSync(
          "./node_modules/.bin/drizzle-kit",
          [
            "export",
            "--dialect",
            "postgresql",
            "--schema",
            "./src/server/db/schema.ts",
          ],
          {
            encoding: "utf8",
            env: { ...process.env, DATABASE_URL: databaseUrl },
          }
        );
        await client.query(schema);
      } else {
        const names = new Set(
          tables.rows.map((row: { table_name: string }) => row.table_name)
        );
        assert.ok(
          names.has("users") &&
            names.has("companies") &&
            names.has("memberships"),
          "Existing public tables are not a recognized application schema; refusing to continue"
        );
        const versionColumn = await client.query(
          "select 1 from information_schema.columns where table_schema = 'public' and table_name = 'users' and column_name = 'session_version'"
        );
        assert.equal(
          versionColumn.rowCount,
          1,
          "Existing application schema is missing session_version"
        );
      }

      const [
        { db },
        { users, companies, memberships },
        { Elysia },
        { authController },
        { companiesController },
        { membershipsController },
        { stocksController },
        { movementsController },
        { authPlugin },
        { AuthService },
        { MembershipsService },
        { UserRole },
      ] = await Promise.all([
        import("../src/server/db/index"),
        import("../src/server/db/schema"),
        import("elysia"),
        import("../src/models/auth/mvc/controller"),
        import("../src/models/companies/mvc/controller"),
        import("../src/models/memberships/mvc/controller"),
        import("../src/models/stocks/mvc/controller"),
        import("../src/models/movements/mvc/controller"),
        import("../src/server/plugins/auth"),
        import("../src/models/auth/mvc/service"),
        import("../src/models/memberships/mvc/service"),
        import("../src/core/constants"),
      ]);
      integrationDb = db;
      const app = new Elysia({ prefix: "/api/v1" })
        .use(authPlugin)
        .use(authController)
        .use(companiesController)
        .use(membershipsController)
        .use(stocksController)
        .use(movementsController);
      const { hash } = await import("bcryptjs");
      const marker = randomUUID();
      const password = "integration-password";
      const passwordHash = await hash(password, 4);
      const [admin] = await db
        .insert(users)
        .values({
          name: "Integration Admin",
          paternalLastName: "Test",
          maternalLastName: "User",
          email: `${marker}@example.test`,
          password: passwordHash,
        })
        .returning();
      assert.ok(admin);
      const [viewer] = await db
        .insert(users)
        .values({
          name: "Integration Viewer",
          paternalLastName: "Test",
          maternalLastName: "User",
          email: `viewer-${marker}@example.test`,
          password: passwordHash,
        })
        .returning();
      assert.ok(viewer);
      const [company] = await db
        .insert(companies)
        .values({
          name: `Integration ${marker}`,
          country: "PE",
        })
        .returning();
      assert.ok(company);
      await db.insert(memberships).values([
        { userId: admin.id, companyId: company.id, role: UserRole.ADMIN },
        { userId: viewer.id, companyId: company.id, role: UserRole.VIEWER },
      ]);

      const request = (path: string, init?: RequestInit) =>
        app.handle(new Request(`http://localhost/api/v1${path}`, init));
      for (const role of Object.values(UserRole)) {
        const [member] = await db.insert(users).values({
          name: "Role test",
          paternalLastName: "Test",
          maternalLastName: "User",
          email: `role-${role}-${marker}@example.test`,
          password: passwordHash,
        }).returning();
        assert.ok(member);
        await db.insert(memberships).values({ userId: member.id, companyId: company.id, role });
        const roleLogin = await request("/auth/login", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ email: member.email, password }),
        });
        assert.equal(roleLogin.status, 200);
        const roleCookie = roleLogin.headers.get("set-cookie")!.split(";")[0]!;
        if (role === UserRole.VIEWER) {
          const headers = {
            cookie: roleCookie,
            "content-type": "application/json",
          };
          const productId = randomUUID();
          const variantId = randomUUID();
          const warehouseId = randomUUID();
          assert.equal((await request("/stocks/adjust", {
            method: "POST",
            headers,
            body: JSON.stringify({ productId, variantId, warehouseId, quantity: 1, reservedQuantity: 0 }),
          })).status, 403);
          assert.equal((await request("/stocks/transfer", {
            method: "POST",
            headers,
            body: JSON.stringify({
              productId, variantId, fromWarehouseId: warehouseId,
              toWarehouseId: randomUUID(), quantity: 1,
            }),
          })).status, 403);
          assert.equal((await request("/movements/", {
            method: "POST",
            headers,
            body: JSON.stringify({
              type: "entry", reason: "purchase", warehouseDestinationId: warehouseId,
              items: [{ productId, variantId, quantity: 1 }],
            }),
          })).status, 403);
        }
        const memberList = await request("/memberships/", { headers: { cookie: roleCookie } });
        assert.equal(memberList.status, [UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.MANAGER].includes(role) ? 200 : 403);
        const companyUpdate = await request("/companies/my-company", {
          method: "PATCH",
          headers: { cookie: roleCookie, "content-type": "application/json" },
          body: JSON.stringify({ name: company.name }),
        });
        assert.equal(companyUpdate.status, [UserRole.ADMIN, UserRole.SUPER_ADMIN].includes(role) ? 200 : 403);
      }
      const login = await request("/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: admin.email, password }),
      });
      assert.equal(login.status, 200);
      const cookie = login.headers.get("set-cookie");
      assert.ok(
        cookie?.includes("session="),
        "login must issue an HTTP-only session cookie"
      );
      assert.ok(cookie?.toLowerCase().includes("httponly"));
      const adminCookie = cookie!.split(";")[0]!;
      const loginBody = await login.json();
      assert.equal(JSON.stringify(loginBody).includes(passwordHash), false);
      const { SignJWT } = await import("jose");
      const legacyToken = await new SignJWT({
        userId: admin.id,
        email: admin.email,
        name: admin.name,
        companyId: company.id,
        role: UserRole.ADMIN,
      })
        .setProtectedHeader({ alg: "HS256" })
        .setExpirationTime("8h")
        .sign(new TextEncoder().encode(process.env.JWT_SECRET));
      assert.equal(
        (
          await request("/auth/me", {
            headers: { cookie: `session=${legacyToken}` },
          })
        ).status,
        401,
        "legacy JWT without sessionVersion is rejected"
      );

      const viewerLogin = await request("/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: viewer.email, password }),
      });
      const viewerCookie = viewerLogin.headers
        .get("set-cookie")!
        .split(";")[0]!;
      assert.equal(viewerLogin.status, 200);
      const viewerSession = await request("/auth/me", {
        headers: { cookie: viewerCookie },
      });
      assert.equal(viewerSession.status, 200);
      assert.equal((await viewerSession.json()).role, UserRole.VIEWER);
      const deniedCompany = await request("/companies/my-company", {
        method: "PATCH",
        headers: { cookie: viewerCookie, "content-type": "application/json" },
        body: JSON.stringify({ name: "Unauthorized" }),
      });
      assert.equal(deniedCompany.status, 403, "viewer cannot update company");
      const denied = await request("/memberships/", {
        method: "POST",
        headers: { cookie: viewerCookie, "content-type": "application/json" },
        body: JSON.stringify({
          name: "Nope",
          paternalLastName: "Nope",
          maternalLastName: "Nope",
          avatar: null,
          email: `denied-${marker}@example.test`,
          password,
          isActive: true,
          role: UserRole.VIEWER,
        }),
      });
      assert.equal(denied.status, 403, "viewer cannot create memberships");
      assert.equal(
        await db
          .select()
          .from(users)
          .where(
            (await import("drizzle-orm")).eq(
              users.email,
              `denied-${marker}@example.test`
            )
          )
          .then((rows) => rows.length),
        0,
        "denied membership creation must not create an account"
      );
      const allowed = await request("/memberships/", {
        headers: { cookie: adminCookie },
      });
      assert.equal(allowed.status, 200);
      assert.equal(
        JSON.stringify(await allowed.json()).includes(passwordHash),
        false
      );

      const [otherCompany] = await db.insert(companies).values({
        name: `Other ${marker}`,
        country: "PE",
      }).returning();
      assert.ok(otherCompany);
      await db.insert(memberships).values({
        userId: viewer.id,
        companyId: otherCompany.id,
        role: UserRole.VIEWER,
        isActive: false,
      });
      const deniedSwitch = await request("/auth/switch-company", {
        method: "POST",
        headers: { cookie: viewerCookie, "content-type": "application/json" },
        body: JSON.stringify({ companyId: otherCompany.id }),
      });
      assert.equal(deniedSwitch.status, 400, "cannot select an inactive membership");
      await db.update(memberships).set({ isActive: true }).where(
        (await import("drizzle-orm")).and(
          (await import("drizzle-orm")).eq(memberships.userId, viewer.id),
          (await import("drizzle-orm")).eq(memberships.companyId, otherCompany.id)
        )
      );
      const allowedSwitch = await request("/auth/switch-company", {
        method: "POST",
        headers: { cookie: viewerCookie, "content-type": "application/json" },
        body: JSON.stringify({ companyId: otherCompany.id }),
      });
      assert.equal(allowedSwitch.status, 200, "can select an active membership");
      await db.update(users).set({ isActive: false }).where(
        (await import("drizzle-orm")).eq(users.id, viewer.id)
      );
      assert.equal((await request("/auth/my-companies", { headers: { cookie: viewerCookie } })).status, 401);
      assert.equal((await request("/memberships/", { headers: { cookie: viewerCookie } })).status, 401);
      await db.update(users).set({ isActive: true }).where(
        (await import("drizzle-orm")).eq(users.id, viewer.id)
      );

      const [before] = await db
        .select()
        .from(users)
        .where((await import("drizzle-orm")).eq(users.id, viewer.id));
      assert.ok(before);
      const profilePatch = await request(`/memberships/${viewer.id}`, {
        method: "PATCH",
        headers: { cookie: adminCookie, "content-type": "application/json" },
        body: JSON.stringify({ role: UserRole.CLERK, name: "Tampered" }),
      });
      assert.equal(
        profilePatch.status,
        422,
        "membership PATCH rejects global profile fields"
      );
      const [after] = await db
        .select()
        .from(users)
        .where((await import("drizzle-orm")).eq(users.id, viewer.id));
      assert.ok(after);
      assert.equal(after.name, before.name);

      const noCompany = await db
        .insert(users)
        .values({
          name: "Onboarding",
          paternalLastName: "No",
          maternalLastName: "Company",
          email: `onboarding-${marker}@example.test`,
          password: passwordHash,
        })
        .returning();
      const onboardingLogin = await request("/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: noCompany[0]!.email, password }),
      });
      const onboardingCookie = onboardingLogin.headers
        .get("set-cookie")!
        .split(";")[0]!;
      assert.equal(
        (
          await request("/auth/my-companies", {
            headers: { cookie: onboardingCookie },
          })
        ).status,
        200
      );
      assert.equal(
        (
          await request("/memberships/", {
            headers: { cookie: onboardingCookie },
          })
        ).status,
        403
      );
      await db
        .update(users)
        .set({ isActive: false })
        .where((await import("drizzle-orm")).eq(users.id, noCompany[0]!.id));
      assert.equal(
        (
          await request("/auth/my-companies", {
            headers: { cookie: onboardingCookie },
          })
        ).status,
        401,
        "inactive accounts cannot use account-scope endpoints"
      );

      const staleCookie = adminCookie;
      await db
        .update(memberships)
        .set({ isActive: false })
        .where((await import("drizzle-orm")).eq(memberships.userId, admin.id));
      assert.equal(
        (await request("/memberships/", { headers: { cookie: staleCookie } }))
          .status,
        403
      );
      assert.equal(
        (
          await request("/auth/my-companies", {
            headers: { cookie: staleCookie },
          })
        ).status,
        200
      );

      const resetToken = await AuthService.forgotPassword(admin.email);
      assert.ok(resetToken);
      const resetResults = await Promise.allSettled([
        AuthService.resetPassword({
          token: resetToken!,
          password: "new-password-1",
        }),
        AuthService.resetPassword({
          token: resetToken!,
          password: "new-password-2",
        }),
      ]);
      assert.equal(
        resetResults.filter((result) => result.status === "fulfilled").length,
        1,
        "exactly one concurrent reset may consume the token"
      );
      assert.equal(
        (await request("/auth/me", { headers: { cookie: adminCookie } }))
          .status,
        401,
        "JWT issued before reset is rejected by the API"
      );
      const { verifyToken } = await import("../src/lib/jwt");
      const { resolveSession } = await import("../src/server/auth/session");
      const oldPayload = await verifyToken(adminCookie.slice("session=".length));
      assert.equal(await resolveSession(oldPayload), null, "SSR session resolution rejects a pre-reset JWT");
      const newPassword = resetResults[0]?.status === "fulfilled" ? "new-password-1" : "new-password-2";
      const newLogin = await request("/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: admin.email, password: newPassword }),
      });
      assert.equal(newLogin.status, 200, "new password allows login after reset");
      const newCookie = newLogin.headers.get("set-cookie")!.split(";")[0]!;
      assert.equal((await request("/auth/me", { headers: { cookie: newCookie } })).status, 200);

      // Competing removal attempts serialize on the company row; neither may leave zero admins.
      const [admin2] = await db
        .insert(users)
        .values({
          name: "Second Admin",
          paternalLastName: "Test",
          maternalLastName: "User",
          email: `admin2-${marker}@example.test`,
          password: passwordHash,
        })
        .returning();
      assert.ok(admin2);
      const [adminCompany] = await db
        .insert(companies)
        .values({ name: `Admin race ${marker}`, country: "PE" })
        .returning();
      assert.ok(adminCompany);
      await db.insert(memberships).values([
        { userId: admin.id, companyId: adminCompany.id, role: UserRole.ADMIN },
        { userId: admin2.id, companyId: adminCompany.id, role: UserRole.ADMIN },
      ]);
      const actor = {
        userId: admin.id,
        sessionVersion: admin.sessionVersion + 1,
        companyId: adminCompany.id,
        role: UserRole.ADMIN,
      };
      const actor2 = {
        userId: admin2.id,
        sessionVersion: admin2.sessionVersion,
        companyId: adminCompany.id,
        role: UserRole.ADMIN,
      };
      const race = await Promise.allSettled([
        MembershipsService.update(
          adminCompany.id,
          admin.id,
          { isActive: false },
          actor
        ),
        MembershipsService.update(
          adminCompany.id,
          admin2.id,
          { isActive: false },
          actor2
        ),
      ]);
      assert.equal(
        race.filter((result) => result.status === "fulfilled").length,
        1
      );
      const remaining = await db
        .select()
        .from(memberships)
        .where(
          (await import("drizzle-orm")).and(
            (await import("drizzle-orm")).eq(
              memberships.companyId,
              adminCompany.id
            ),
            (await import("drizzle-orm")).eq(memberships.isActive, true)
          )
        );
      assert.equal(remaining.length, 1);

      // Verify the actual additive migration twice in a rollback-only transaction.
      await client.query("BEGIN");
      try {
        await client.query(
          "ALTER TABLE public.users DROP COLUMN session_version"
        );
        const migration = await readFile(
          "db/migrations/20261030_session_version.sql",
          "utf8"
        );
        await client.query(migration);
        await client.query(migration);
        const preserved = await client.query(
          "select email, session_version from public.users where email = $1",
          [admin.email]
        );
        assert.equal(preserved.rows[0]?.email, admin.email);
        assert.equal(preserved.rows[0]?.session_version, 0);
        await client.query("ALTER TABLE public.users ALTER COLUMN session_version SET DEFAULT 1");
        await client.query("SAVEPOINT incompatible_column");
        await assert.rejects(client.query(migration), /incompatible type, nullability, or default/);
        await client.query("ROLLBACK TO SAVEPOINT incompatible_column");
      } finally {
        await client.query("ROLLBACK");
      }
    } finally {
      await integrationDb?.$client.end();
      await client.end();
    }
  }
);
