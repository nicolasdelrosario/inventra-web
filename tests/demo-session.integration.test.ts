import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash, createHmac, randomBytes, randomUUID } from "node:crypto";
import test from "node:test";

import { asc, count, eq } from "drizzle-orm";
import { SignJWT } from "jose";

import { MovementReason, MovementType, UserRole } from "../src/core/constants";

const databaseUrl = process.env.TEST_DEMO_DATABASE_URL;
const randomDemoIp = () =>
  `2001:db8:${randomBytes(12)
    .toString("hex")
    .match(/.{1,4}/g)!
    .join(":")}`;

test(
  "demo sessions are derived from tenant marker and expire server-side",
  {
    skip: !databaseUrl
      ? "Set TEST_DEMO_DATABASE_URL to disposable demo_session_test PostgreSQL"
      : false,
  },
  async (context) => {
    const target = new URL(databaseUrl!);
    assert.ok(["127.0.0.1", "localhost", "::1"].includes(target.hostname));
    assert.equal(target.pathname, "/demo_session_test");
    assert.equal(process.env.INTEGRATION_ALLOW_SCHEMA_RESET, "1");
    Object.assign(process.env, {
      NODE_ENV: "test",
      DATABASE_URL: databaseUrl,
      JWT_SECRET: "demo-session-test-secret-never-use-in-production",
      TRUSTED_PROXY_IP_HEADER: "x-demo-client-ip",
      CRON_SECRET: "demo-cleanup-test-secret-at-least-32-chars",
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
          names.has("demo_spaces") && names.has("memberships"),
          "Refusing non-empty DB without demo schema"
        );
      }

      const [{ db }, schema, { resolveSession }] = await Promise.all([
        import("../src/server/db/index"),
        import("../src/server/db/schema"),
        import("../src/server/auth/session"),
      ]);
      integrationDb = db;
      const marker = randomUUID();
      const [companyA, companyB] = await Promise.all([
        db
          .insert(schema.companies)
          .values({ name: `Demo A ${marker}`, country: "PE" })
          .returning()
          .then((rows) => rows[0]),
        db
          .insert(schema.companies)
          .values({ name: `Demo B ${marker}`, country: "PE" })
          .returning()
          .then((rows) => rows[0]),
      ]);
      const users = await db
        .insert(schema.users)
        .values([
          {
            name: "Demo",
            paternalLastName: "Visitor",
            maternalLastName: "A",
            email: `demo-a-${marker}@example.test`,
            password: "unused",
          },
          {
            name: "Demo",
            paternalLastName: "Visitor",
            maternalLastName: "B",
            email: `demo-b-${marker}@example.test`,
            password: "unused",
          },
        ])
        .returning();
      assert.ok(companyA && companyB && users.length === 2);
      const [userA, userB] = users;
      await db.insert(schema.memberships).values([
        { userId: userA!.id, companyId: companyA!.id },
        { userId: userB!.id, companyId: companyB!.id },
      ]);
      await db.insert(schema.demoSpaces).values([
        { companyId: companyA!.id, expiresAt: new Date(Date.now() + 60_000) },
        { companyId: companyB!.id, expiresAt: new Date(Date.now() - 1_000) },
      ]);

      const valid = await resolveSession({
        userId: userA!.id,
        email: userA!.email,
        name: userA!.name,
        sessionVersion: 0,
        companyId: companyA!.id,
      });
      assert.equal(valid?.isDemo, true);
      assert.equal(valid?.companyId, companyA!.id);
      const expired = await resolveSession({
        userId: userB!.id,
        email: userB!.email,
        name: userB!.name,
        sessionVersion: 0,
        companyId: companyB!.id,
      });
      assert.equal(expired, null);
      const crossTenant = await resolveSession({
        userId: userA!.id,
        email: userA!.email,
        name: userA!.name,
        sessionVersion: 0,
        companyId: companyB!.id,
      });
      assert.equal(crossTenant?.companyId, undefined);

      const [
        { DemoService },
        fullSchema,
        { RateLimitError },
        { InventoryAlertsService },
        { AccountService },
        { InvitationsService },
        { AuthService },
        { ServiceError },
        { enforceDemoQuota },
      ] = await Promise.all([
        import("../src/models/demo/mvc/service"),
        import("../src/server/db/schema"),
        import("../src/core/errors"),
        import("../src/models/inventory-alerts/mvc/service"),
        import("../src/models/account/mvc/service"),
        import("../src/models/invitations/mvc/service"),
        import("../src/models/auth/mvc/service"),
        import("../src/core/errors"),
        import("../src/models/demo/quotas"),
      ]);
      const creationIp = randomDemoIp();
      const created = await Promise.all([
        DemoService.create(creationIp),
        DemoService.create(creationIp),
        DemoService.create(creationIp),
      ]);
      assert.equal(new Set(created.map((demo) => demo.companyId)).size, 3);
      await assert.rejects(
        DemoService.create(creationIp),
        (error: unknown) => error instanceof RateLimitError
      );

      const rateEvents = fullSchema.demoCreationRateEvents;
      const ipHash = (ip: string) =>
        createHmac("sha256", process.env.JWT_SECRET!).update(ip).digest("hex");
      const [oldestEvent] = await db
        .select({ id: rateEvents.id })
        .from(rateEvents)
        .where(eq(rateEvents.ipHash, ipHash(creationIp)))
        .orderBy(asc(rateEvents.createdAt))
        .limit(1);
      assert.ok(oldestEvent);
      await db
        .update(rateEvents)
        .set({ createdAt: new Date(Date.now() - 50 * 60_000) })
        .where(eq(rateEvents.id, oldestEvent.id));
      await assert.rejects(
        DemoService.create(creationIp),
        (error: unknown) =>
          error instanceof RateLimitError &&
          error.retryAfterSeconds > 590 &&
          error.retryAfterSeconds <= 600
      );
      await db
        .update(rateEvents)
        .set({ createdAt: new Date(Date.now() - 61 * 60_000) })
        .where(eq(rateEvents.id, oldestEvent.id));
      await DemoService.create(creationIp);

      const failureIp = randomDemoIp();
      const countSpaces = () =>
        db.select({ count: count() }).from(fullSchema.demoSpaces);
      const spacesBeforeFailure = await countSpaces();
      const { MovementsService } =
        await import("../src/models/movements/mvc/service");
      const failure = new Error("synthetic demo seed failure");
      const seed = context.mock.method(
        MovementsService,
        "createInTransaction",
        async () => {
          throw failure;
        }
      );
      try {
        await assert.rejects(
          DemoService.create(failureIp),
          (error) => error === failure
        );
      } finally {
        seed.mock.restore();
      }
      assert.deepEqual(await countSpaces(), spacesBeforeFailure);
      assert.equal(
        (
          await db
            .select()
            .from(rateEvents)
            .where(eq(rateEvents.ipHash, ipHash(failureIp)))
        ).length,
        0
      );
      await DemoService.create(failureIp);

      const demoAccount = created[0]!;
      const demoSession = {
        userId: demoAccount.id,
        email: demoAccount.email,
        name: demoAccount.name,
        sessionVersion: 0,
        companyId: demoAccount.companyId,
        role: UserRole.ADMIN,
        isDemo: true,
        demoExpiresAt: demoAccount.expiresAt.getTime(),
      };
      await assert.rejects(
        AccountService.updateProfile(demoSession, {
          name: "Changed",
          paternalLastName: "Name",
          maternalLastName: "Demo",
        }),
        (error: unknown) => error instanceof ServiceError
      );
      await assert.rejects(
        InvitationsService.create(demoAccount.companyId, demoSession, {
          email: "invite@example.invalid",
          role: UserRole.VIEWER,
        }),
        (error: unknown) => error instanceof ServiceError
      );
      await assert.rejects(
        InvitationsService.accept("x".repeat(48), demoSession, {}),
        (error: unknown) => error instanceof ServiceError
      );
      assert.equal(
        await AuthService.forgotPassword(demoAccount.email, randomDemoIp()),
        undefined
      );
      const resetToken = randomUUID();
      const resetTokenHash = createHash("sha256")
        .update(resetToken)
        .digest("hex");
      const [storedDemoUser] = await db
        .update(fullSchema.users)
        .set({
          resetPasswordToken: resetTokenHash,
          resetPasswordExpires: new Date(Date.now() + 60_000),
        })
        .where(eq(fullSchema.users.id, demoAccount.id))
        .returning({ password: fullSchema.users.password });
      await assert.rejects(
        AuthService.resetPassword(
          { token: resetToken, password: "demo-password-new" },
          randomDemoIp()
        ),
        (error: unknown) => error instanceof ServiceError
      );
      const [unchangedDemoUser] = await db
        .select({ password: fullSchema.users.password })
        .from(fullSchema.users)
        .where(eq(fullSchema.users.id, demoAccount.id));
      assert.equal(unchangedDemoUser?.password, storedDemoUser?.password);
      for (const demo of created) {
        const [productCount] = await db
          .select({ count: count() })
          .from(fullSchema.products)
          .where(eq(fullSchema.products.companyId, demo.companyId));
        const [movementCount] = await db
          .select({ count: count() })
          .from(fullSchema.movements)
          .where(eq(fullSchema.movements.companyId, demo.companyId));
        const [kardexCount] = await db
          .select({ count: count() })
          .from(fullSchema.kardex)
          .where(eq(fullSchema.kardex.companyId, demo.companyId));
        assert.equal(productCount?.count, 2);
        assert.equal(movementCount?.count, 6);
        assert.ok((kardexCount?.count ?? 0) >= 7);
        const [variantCount] = await db
          .select({ count: count() })
          .from(fullSchema.productVariants)
          .where(eq(fullSchema.productVariants.companyId, demo.companyId));
        const [customFieldValueCount] = await db
          .select({ count: count() })
          .from(fullSchema.productCustomFieldValues)
          .where(
            eq(fullSchema.productCustomFieldValues.companyId, demo.companyId)
          );
        assert.equal(variantCount?.count, 3);
        assert.equal(customFieldValueCount?.count, 1);
        const orders = await db
          .select({ status: fullSchema.purchaseOrders.status })
          .from(fullSchema.purchaseOrders)
          .where(eq(fullSchema.purchaseOrders.companyId, demo.companyId));
        assert.deepEqual(
          new Set(orders.map((order) => order.status)),
          new Set(["draft", "partial", "received"])
        );
        const [receiptCount] = await db
          .select({ count: count() })
          .from(fullSchema.purchaseOrderReceipts)
          .where(
            eq(fullSchema.purchaseOrderReceipts.companyId, demo.companyId)
          );
        assert.equal(receiptCount?.count, 2);
        const stockRows = await db
          .select({ quantity: fullSchema.stock.quantity })
          .from(fullSchema.stock)
          .where(eq(fullSchema.stock.companyId, demo.companyId));
        assert.equal(
          stockRows.reduce((total, row) => total + row.quantity, 0),
          27
        );
        const alerts = await InventoryAlertsService.list(
          demo.companyId,
          demo.id
        );
        const alertTypes = new Set(alerts.map((alert) => alert.type));
        assert.ok(alertTypes.has("stock_low"));
        assert.ok(alertTypes.has("lot_expiring"));
        const [auditCount] = await db
          .select({ count: count() })
          .from(fullSchema.auditEvents)
          .where(eq(fullSchema.auditEvents.companyId, demo.companyId));
        assert.ok((auditCount?.count ?? 0) >= 6);
      }

      const quotaDemo = created[1]!;
      await db.insert(fullSchema.products).values(
        Array.from({ length: 98 }, (_, index) => ({
          companyId: quotaDemo.companyId,
          name: `Quota product ${index}`,
          sku: `QUOTA-${index}`,
        }))
      );
      await assert.rejects(
        db.transaction((tx) =>
          enforceDemoQuota(tx, quotaDemo.companyId, "products")
        ),
        (error: unknown) => error instanceof ServiceError
      );
      await db.insert(fullSchema.warehouses).values(
        Array.from({ length: 8 }, (_, index) => ({
          companyId: quotaDemo.companyId,
          name: `Quota warehouse ${index}`,
        }))
      );
      await assert.rejects(
        db.transaction((tx) =>
          enforceDemoQuota(tx, quotaDemo.companyId, "warehouses")
        ),
        (error: unknown) => error instanceof ServiceError
      );
      await db.insert(fullSchema.movements).values(
        Array.from({ length: 494 }, () => ({
          companyId: quotaDemo.companyId,
          type: MovementType.ENTRY,
          reason: MovementReason.MANUAL,
        }))
      );
      await assert.rejects(
        db.transaction((tx) =>
          enforceDemoQuota(tx, quotaDemo.companyId, "movements")
        ),
        (error: unknown) => error instanceof ServiceError
      );

      const expiringDemo = created[2]!;
      await db
        .update(fullSchema.demoSpaces)
        .set({ expiresAt: new Date(Date.now() - 1000) })
        .where(eq(fullSchema.demoSpaces.companyId, expiringDemo.companyId));
      const [demoProduct] = await db
        .select({ id: fullSchema.products.id })
        .from(fullSchema.products)
        .where(eq(fullSchema.products.companyId, expiringDemo.companyId))
        .limit(1);
      assert.ok(demoProduct);
      await db.insert(fullSchema.attachments).values({
        companyId: expiringDemo.companyId,
        productId: demoProduct.id,
        bucketName: "inventra-test",
        objectKey: `demo-cleanup/${expiringDemo.companyId}/test.pdf`,
        fileName: "test.pdf",
        mimeType: "application/pdf",
        sizeBytes: 100,
        status: "ready",
      });
      const [ordinaryCompany] = await db
        .insert(fullSchema.companies)
        .values({ name: `Ordinary ${marker}`, country: "PE" })
        .returning({ id: fullSchema.companies.id });
      assert.ok(ordinaryCompany);
      const cleanup = await DemoService.cleanupExpired();
      assert.ok(cleanup.deleted >= 1);
      const remainingDemo = await db
        .select({ id: fullSchema.companies.id })
        .from(fullSchema.companies)
        .where(eq(fullSchema.companies.id, expiringDemo.companyId));
      const remainingOrdinary = await db
        .select({ id: fullSchema.companies.id })
        .from(fullSchema.companies)
        .where(eq(fullSchema.companies.id, ordinaryCompany.id));
      const queuedObjects = await db
        .select({
          objectKey: fullSchema.attachmentObjectCleanupQueue.objectKey,
        })
        .from(fullSchema.attachmentObjectCleanupQueue)
        .where(
          eq(
            fullSchema.attachmentObjectCleanupQueue.objectKey,
            `demo-cleanup/${expiringDemo.companyId}/test.pdf`
          )
        );
      assert.equal(remainingDemo.length, 0);
      assert.equal(remainingOrdinary.length, 1);
      assert.equal(queuedObjects.length, 1);

      const { POST: cleanupRoute } =
        await import("../src/app/api/cron/demo-cleanup/route");
      const unauthorizedCleanup = await cleanupRoute(
        new Request("http://localhost/api/cron/demo-cleanup", {
          method: "POST",
        })
      );
      assert.equal(unauthorizedCleanup.status, 401);
      const authorizedCleanup = await cleanupRoute(
        new Request("http://localhost/api/cron/demo-cleanup", {
          method: "POST",
          headers: {
            authorization: `Bearer ${process.env.CRON_SECRET}`,
          },
        })
      );
      assert.equal(authorizedCleanup.status, 200);
      assert.deepEqual(await authorizedCleanup.json(), { deleted: 0 });

      const [{ Elysia }, { demoController }] = await Promise.all([
        import("elysia"),
        import("../src/models/demo/mvc/controller"),
      ]);
      const endpointIp = new URL(`http://[${randomDemoIp()}]`).hostname.slice(1, -1);
      const endpoint = new Elysia().use(demoController);
      const startDemo = (sessionToken?: string) =>
        endpoint.handle(new Request("http://localhost/demo/start", {
          method: "POST",
          headers: {
            "x-demo-client-ip": endpointIp,
            ...(sessionToken ? { cookie: `session=${sessionToken}` } : {}),
          },
        }));
      const response = await startDemo();
      assert.equal(response.status, 200);
      const started = await response.json();
      const cookie = response.headers.get("set-cookie");
      assert.match(cookie ?? "", /HttpOnly/i);
      assert.match(cookie ?? "", /Max-Age=7200/i);
      assert.doesNotMatch(cookie ?? "", /;\s*Secure\b/i);
      const token = cookie?.match(/session=([^;]+)/)?.[1];
      assert.ok(token);
      const claims = JSON.parse(
        Buffer.from(token!.split(".")[1]!, "base64url").toString("utf8")
      ) as { exp: number; companyId: string };
      assert.ok(claims.exp > Math.floor(Date.now() / 1000) + 7000);
      assert.ok(claims.exp <= Math.floor(Date.now() / 1000) + 7200);

      const spacesBeforeRetry = await countSpaces();
      const retry = await startDemo(token);
      assert.equal(retry.status, 200);
      assert.deepEqual(await retry.json(), started);
      assert.equal(retry.headers.get("set-cookie"), null);
      assert.deepEqual(await countSpaces(), spacesBeforeRetry);
      const rateCount = () => db
        .select({ count: count() })
        .from(rateEvents)
        .where(eq(rateEvents.ipHash, ipHash(endpointIp)));
      assert.deepEqual(await rateCount(), [{ count: 1 }]);

      const [account] = await db.insert(schema.users).values({
        name: "Cuenta de prueba",
        paternalLastName: "Integración",
        maternalLastName: "Demo",
        email: `regular-${marker}@example.test`,
        password: "unused-integration-password",
      }).returning();
      assert.ok(account);
      const accountToken = await new SignJWT({
        userId: account.id,
        email: account.email,
        name: account.name,
        sessionVersion: 0,
      })
        .setProtectedHeader({ alg: "HS256" })
        .setExpirationTime("1h")
        .sign(new TextEncoder().encode(process.env.JWT_SECRET));
      const blocked = await startDemo(accountToken);
      assert.equal(blocked.status, 400);
      assert.equal(blocked.headers.get("set-cookie"), null);
      assert.deepEqual(await rateCount(), [{ count: 1 }]);

      await db.update(schema.demoSpaces)
        .set({ expiresAt: new Date(Date.now() - 1000) })
        .where(eq(schema.demoSpaces.companyId, claims.companyId));
      const restarted = await startDemo(token);
      assert.equal(restarted.status, 200);
      const restartedToken = restarted.headers.get("set-cookie")?.match(/session=([^;]+)/)?.[1];
      assert.ok(restartedToken);
      assert.notEqual(restartedToken, token);
      assert.deepEqual(await rateCount(), [{ count: 2 }]);
    } finally {
      if (integrationDb) await integrationDb.$client.end();
      await client.end();
    }
  }
);
