import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash, createHmac, randomBytes, randomInt, randomUUID } from "node:crypto";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

const databaseUrl = process.env.TEST_ACCESS_DATABASE_URL ?? process.env.TEST_DATABASE_URL;

test(
  "access, memberships and reset integration",
  {
    skip: !databaseUrl
      ? "Set TEST_ACCESS_DATABASE_URL to a disposable loopback PostgreSQL database named access_test"
      : false,
  },
  async () => {
    const target = new URL(databaseUrl!);
    assert.ok(
      ["127.0.0.1", "localhost", "::1"].includes(target.hostname),
      "The access integration database must use loopback"
    );
    assert.equal(
      target.pathname,
      "/access_test",
      "The access integration database must be named access_test"
    );
    assert.equal(
      process.env.INTEGRATION_ALLOW_SCHEMA_RESET,
      "1",
      "Set INTEGRATION_ALLOW_SCHEMA_RESET=1 to bootstrap an empty disposable test database"
    );
    const certificateDirectory = await mkdtemp(join(tmpdir(), "inventra-smtp-test-"));
    const keyPath = join(certificateDirectory, "key.pem");
    const certificatePath = join(certificateDirectory, "cert.pem");
    execFileSync("openssl", [
      "req", "-x509", "-newkey", "rsa:2048", "-nodes", "-keyout", keyPath,
      "-out", certificatePath, "-days", "1", "-subj", "/CN=localhost",
      "-addext", "subjectAltName=DNS:localhost,IP:127.0.0.1",
    ]);
    const [{ SMTPServer }, certificate, key] = await Promise.all([
      import("smtp-server"),
      readFile(certificatePath, "utf8"),
      readFile(keyPath, "utf8"),
    ]);
    const smtpMessages: string[] = [];
    let rejectNextMail = false;
    const smtp = new SMTPServer({
      key,
      cert: certificate,
      authOptional: false,
      onAuth(auth, _session, callback) {
        if (
          auth.username === "smtp-test-user" &&
          auth.password === "smtp-test-password-only"
        ) {
          callback(null, { user: auth.username });
        } else {
          callback(new Error("local SMTP authentication failed"));
        }
      },
      onData(stream, _session, callback) {
        let message = "";
        stream.on("data", (chunk: Buffer) => (message += chunk.toString()));
        stream.on("end", () => {
          smtpMessages.push(message);
          callback(rejectNextMail ? new Error("local SMTP failure") : null, "accepted");
          rejectNextMail = false;
        });
      },
    });
    await new Promise<void>((resolve) => {
      smtp.listen(0, "127.0.0.1", resolve);
    });
    const smtpPort = (smtp.server.address() as { port: number }).port;
    Object.assign(process.env, {
      NODE_ENV: "test",
      DATABASE_URL: databaseUrl,
      JWT_SECRET: "integration-test-secret-never-use-in-production",
      COOKIE_SECURE: "false",
      NEXT_PUBLIC_API_URL: "http://localhost:3000",
      SMTP_HOST: "localhost",
      SMTP_PORT: String(smtpPort),
      SMTP_USER: "smtp-test-user",
      SMTP_PASS: "smtp-test-password-only",
      SMTP_FROM: "Inventra <no-reply@example.test>",
      SMTP_TLS_CA: certificate,
      APP_URL: "https://inventra.example.test",
      TRUSTED_PROXY_IP_HEADER: "x-trusted-client-ip",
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
        { users, companies, memberships, passwordRecoveryRateEvents },
        { Elysia },
        { authController },
        { companiesController },
        { membershipsController },
        { stocksController },
        { movementsController },
        { productsController },
        { productVariantsController },
        { purchaseOrdersController },
        { lotsController },
        { warehousesController },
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
        import("../src/models/products/mvc/controller"),
        import("../src/models/product-variants/mvc/controller"),
        import("../src/models/purchase-orders/mvc/controller"),
        import("../src/models/lots/mvc/controller"),
        import("../src/models/warehouses/mvc/controller"),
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
        .use(movementsController)
        .use(productsController)
        .use(productVariantsController)
        .use(purchaseOrdersController)
        .use(lotsController)
        .use(warehousesController);
      const request = (
        path: string,
        init?: RequestInit,
        origin = "http://localhost"
      ): Promise<Response> => app.handle(new Request(`${origin}/api/v1${path}`, init));
      const { compare, hash } = await import("bcryptjs");
      const resetTokenFor = async (userId: string) => {
        const token = randomBytes(32).toString("hex");
        await db
          .update(users)
          .set({
            resetPasswordToken: createHash("sha256").update(token).digest("hex"),
            resetPasswordExpires: new Date(Date.now() + 60 * 60 * 1000),
          })
          .where((await import("drizzle-orm")).eq(users.id, userId));
        return token;
      };
      const recoveryRateKey = (scope: string, value: string) =>
        createHmac("sha256", process.env.JWT_SECRET!)
          .update(`${scope}:${value}`)
          .digest("hex");
      const countRateEvents = async (key: string) =>
        (await db
          .select({ id: passwordRecoveryRateEvents.id })
          .from(passwordRecoveryRateEvents)
          .where((await import("drizzle-orm")).eq(passwordRecoveryRateEvents.key, key)))
          .length;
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
      const deliverRecovery = await AuthService.forgotPassword(admin.email, "127.0.0.1");
      assert.equal(typeof deliverRecovery, "function");
      await deliverRecovery!();
      assert.equal(smtpMessages.length, 1);
      const decodedMessage = smtpMessages[0]!.replace(/=\r\n/g, "").replace(/=3D/g, "=");
      assert.match(decodedMessage, /inventra\.example\.test\/restablecer-contrasena\?token=/);
      const deliveredToken = decodedMessage.match(/token=([a-f0-9]{64})/)?.[1];
      assert.ok(deliveredToken);
      const storedReset = await db
        .select({ token: users.resetPasswordToken, expires: users.resetPasswordExpires })
        .from(users)
        .where((await import("drizzle-orm")).eq(users.id, admin.id))
        .then(([row]) => row!);
      assert.equal(storedReset.token, createHash("sha256").update(deliveredToken!).digest("hex"));
      assert.notEqual(storedReset.token, deliveredToken);
      assert.ok(storedReset.expires && storedReset.expires > new Date());

      const genericRequest = (email: string): Promise<Response> => request("/auth/forgot-password", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-trusted-client-ip": "127.0.0.1",
        },
        body: JSON.stringify({ email }),
      });
      const [existingResponse, missingResponse] = await Promise.all([
        genericRequest(admin.email),
        genericRequest(`missing-${marker}@example.test`),
      ]);
      assert.equal(existingResponse.status, 200);
      assert.equal(missingResponse.status, existingResponse.status);
      const existingBody = await existingResponse.json();
      const missingBody = await missingResponse.json();
      assert.deepEqual(existingBody, {
        message: "Si corresponde, recibirás un enlace de recuperación",
      });
      assert.deepEqual(existingBody, missingBody);
      const eventsBeforeUnconfiguredHeader = (await db.select().from(passwordRecoveryRateEvents)).length;
      const withoutTrustedIp = await request("/auth/forgot-password", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-forwarded-for": "127.0.0.1",
        },
        body: JSON.stringify({ email: admin.email }),
      });
      assert.deepEqual(await withoutTrustedIp.json(), missingBody);
      assert.equal(
        (await db.select().from(passwordRecoveryRateEvents)).length,
        eventsBeforeUnconfiguredHeader,
        "unconfigured X-Forwarded-For is ignored"
      );
      const eventsBeforeInvalidIp = (await db.select().from(passwordRecoveryRateEvents)).length;
      for (const invalidIp of ["not-an-ip", "127.0.0.1, 10.0.0.1"]) {
        const invalidIpResponse = await request("/auth/forgot-password", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-trusted-client-ip": invalidIp,
          },
          body: JSON.stringify({ email: admin.email }),
        });
        assert.deepEqual(await invalidIpResponse.json(), missingBody);
      }
      assert.equal(
        (await db.select().from(passwordRecoveryRateEvents)).length,
        eventsBeforeInvalidIp,
        "untrusted or multi-value IP headers do not consume events"
      );
      const resetEventsBeforeUntrustedHeader = await countRateEvents(
        recoveryRateKey("reset-ip", "127.0.0.1")
      );
      const resetWithoutTrustedIp = await request("/auth/reset-password", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-forwarded-for": "127.0.0.1",
        },
        body: JSON.stringify({ token: "invalid-token", password: "invalid-password" }),
      });
      assert.equal(resetWithoutTrustedIp.status, 400);
      assert.deepEqual(await resetWithoutTrustedIp.json(), {
        message: "Token inválido o expirado",
      });
      assert.equal(
        await countRateEvents(recoveryRateKey("reset-ip", "127.0.0.1")),
        resetEventsBeforeUntrustedHeader,
        "reset validation also ignores unconfigured X-Forwarded-For"
      );

      rejectNextMail = true;
      const failedDelivery = await AuthService.forgotPassword(admin.email, "127.0.0.2");
      const originalError = console.error;
      const loggedErrors: unknown[][] = [];
      console.error = (...args: unknown[]) => loggedErrors.push(args);
      try {
        await failedDelivery!();
      } finally {
        console.error = originalError;
      }
      assert.deepEqual(loggedErrors, [["password_recovery_email_failed"]]);
      assert.equal(JSON.stringify(loggedErrors).includes(deliveredToken!), false);
      assert.equal(JSON.stringify(loggedErrors).includes(process.env.SMTP_PASS!), false);

      const [limitedUser] = await db.insert(users).values({
        name: "Recovery limit",
        paternalLastName: "Test",
        maternalLastName: "User",
        email: `limit-${marker}@example.test`,
        password: passwordHash,
      }).returning();
      assert.ok(limitedUser);
      const accountAttempts = await Promise.all(
        Array.from({ length: 8 }, () => AuthService.forgotPassword(limitedUser.email, "127.0.0.3"))
      );
      assert.equal(accountAttempts.filter(Boolean).length, 5, "five concurrent attempts per account are allowed");
      const deniedBurst = await Promise.all(
        Array.from({ length: 30 }, () => AuthService.forgotPassword(limitedUser.email, "127.0.0.3"))
      );
      assert.equal(deniedBurst.filter(Boolean).length, 0);
      assert.equal(
        await countRateEvents(recoveryRateKey("email", limitedUser.email.toLowerCase())),
        5,
        "denied account attempts retain only the latest five rolling-window events"
      );
      assert.equal(
        await countRateEvents(recoveryRateKey("ip", "127.0.0.3")),
        20,
        "denied IP attempts retain only the latest twenty rolling-window events"
      );
      const limitedResponse = await request("/auth/forgot-password", {
        method: "POST",
        headers: { "content-type": "application/json", "x-trusted-client-ip": "127.0.0.3" },
        body: JSON.stringify({ email: limitedUser.email }),
      });
      const unknownLimitedResponse = await request("/auth/forgot-password", {
        method: "POST",
        headers: { "content-type": "application/json", "x-trusted-client-ip": "127.0.0.3" },
        body: JSON.stringify({ email: `unknown-${marker}@example.test` }),
      });
      assert.equal(limitedResponse.status, unknownLimitedResponse.status);
      assert.deepEqual(await limitedResponse.json(), await unknownLimitedResponse.json());
      await db.update(passwordRecoveryRateEvents).set({
        createdAt: new Date(Date.now() - 16 * 60 * 1000),
      });
      assert.equal(
        typeof (await AuthService.forgotPassword(limitedUser.email, "127.0.0.3")),
        "function",
        "a rolling fifteen-minute window expires after fifteen minutes"
      );
      assert.ok(
        (await db.select().from(passwordRecoveryRateEvents)).every(
          (event) => event.createdAt.getTime() > Date.now() - 15 * 60 * 1000
        ),
        "the next request removes expired event rows"
      );

      const ipUsers = await db.insert(users).values(Array.from({ length: 21 }, (_, index) => ({
        name: "Recovery IP limit",
        paternalLastName: "Test",
        maternalLastName: "User",
        email: `ip-limit-${marker}-${index}@example.test`,
        password: passwordHash,
      }))).returning({ email: users.email });
      const ipAttempts = await Promise.all(
        ipUsers.map((user) => AuthService.forgotPassword(user.email, "127.0.0.4"))
      );
      assert.equal(ipAttempts.filter(Boolean).length, 20, "twenty concurrent attempts per IP are allowed");
      assert.equal(await countRateEvents(recoveryRateKey("ip", "127.0.0.4")), 20);

      const ipv6Users = await db.insert(users).values(Array.from({ length: 21 }, (_, index) => ({
        name: "IPv6 normalization",
        paternalLastName: "Test",
        maternalLastName: "User",
        email: `ipv6-limit-${marker}-${index}@example.test`,
        password: passwordHash,
      }))).returning({ email: users.email });
      const ipv6Forms = [
        "2001:db8::1",
        "2001:0DB8:0:0:0:0:0:1",
        "2001:0db8:0:0::1",
        "2001:db8:0:0:0:0:0:1",
      ];
      const originalRecoveryLog = console.error;
      console.error = () => {};
      try {
        for (const [index, user] of ipv6Users.entries()) {
          const response = await request("/auth/forgot-password", {
            method: "POST",
            headers: {
              "content-type": "application/json",
              "x-trusted-client-ip": ipv6Forms[index % ipv6Forms.length]!,
            },
            body: JSON.stringify({ email: user.email }),
          });
          assert.equal(response.status, 200);
          assert.deepEqual(await response.json(), existingBody);
        }
      } finally {
        console.error = originalRecoveryLog;
      }
      assert.equal(await countRateEvents(recoveryRateKey("ip", "2001:db8::1")), 20);
      const [ipv6Blocked] = await db
        .select({ resetPasswordToken: users.resetPasswordToken })
        .from(users)
        .where((await import("drizzle-orm")).eq(users.email, ipv6Users[20]!.email));
      assert.equal(ipv6Blocked!.resetPasswordToken, null, "alternate IPv6 spellings share the IP limit");

      const mappedUsers = await db.insert(users).values(Array.from({ length: 21 }, (_, index) => ({
        name: "Mapped IPv4 normalization",
        paternalLastName: "Test",
        maternalLastName: "User",
        email: `mapped-limit-${marker}-${index}@example.test`,
        password: passwordHash,
      }))).returning({ email: users.email });
      console.error = () => {};
      try {
        for (const [index, user] of mappedUsers.entries()) {
          const response = await request("/auth/forgot-password", {
            method: "POST",
            headers: {
              "content-type": "application/json",
              "x-trusted-client-ip": index % 2 ? "127.0.0.9" : "::ffff:127.0.0.9",
            },
            body: JSON.stringify({ email: user.email }),
          });
          assert.equal(response.status, 200);
          assert.deepEqual(await response.json(), existingBody);
        }
      } finally {
        console.error = originalRecoveryLog;
      }
      assert.equal(await countRateEvents(recoveryRateKey("ip", "127.0.0.9")), 20);
      const [mappedBlocked] = await db
        .select({ resetPasswordToken: users.resetPasswordToken })
        .from(users)
        .where((await import("drizzle-orm")).eq(users.email, mappedUsers[20]!.email));
      assert.equal(mappedBlocked!.resetPasswordToken, null, "IPv4-mapped IPv6 shares the IPv4 limit");

      const mixedUsers = await db.insert(users).values([
        {
          name: "Mixed recovery account",
          paternalLastName: "Test",
          maternalLastName: "User",
          email: `mixed-account-${marker}@example.test`,
          password: passwordHash,
        },
        ...Array.from({ length: 15 }, (_, index) => ({
          name: "Mixed recovery peer",
          paternalLastName: "Test",
          maternalLastName: "User",
          email: `mixed-peer-${marker}-${index}@example.test`,
          password: passwordHash,
        })),
      ]).returning({ email: users.email });
      const sharedAccount = mixedUsers[0]!.email;
      const mixedAttempts = await Promise.all([
        ...Array.from({ length: 5 }, () => AuthService.forgotPassword(sharedAccount, "127.0.0.5")),
        ...Array.from({ length: 5 }, () => AuthService.forgotPassword(sharedAccount, "127.0.0.6")),
        ...mixedUsers.slice(1).map(({ email }) => AuthService.forgotPassword(email, "127.0.0.5")),
      ]);
      assert.equal(
        mixedAttempts.filter(Boolean).length,
        20,
        "mixed concurrent account/IP keys admit exactly five per account and twenty on the shared IP"
      );
      assert.equal(await countRateEvents(recoveryRateKey("email", sharedAccount.toLowerCase())), 5);
      assert.equal(await countRateEvents(recoveryRateKey("ip", "127.0.0.5")), 20);
      assert.equal(
        await AuthService.forgotPassword(sharedAccount, "127.0.0.7"),
        undefined,
        "an exhausted account is still denied when its IP bucket has capacity"
      );
      assert.equal(await countRateEvents(recoveryRateKey("email", sharedAccount.toLowerCase())), 5);
      assert.equal(await countRateEvents(recoveryRateKey("ip", "127.0.0.7")), 1);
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

      const variantOptionsPath = "/purchase-orders/variant-options";
      assert.equal((await request(variantOptionsPath)).status, 401);
      const generationPreviewPath = `/product-variants/${randomUUID()}/generate`;
      assert.equal((await request(generationPreviewPath)).status, 401);
      const roleCookies = new Map<string, string>();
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
        roleCookies.set(role, roleCookie);
        const variantOptions = await request(variantOptionsPath, { headers: { cookie: roleCookie } });
        assert.equal(variantOptions.status, role === UserRole.VIEWER ? 403 : 200);
        const generationPreview = await request(generationPreviewPath, { headers: { cookie: roleCookie } });
        assert.equal(generationPreview.status, [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.MANAGER].includes(role) ? 400 : 403);
        if (role === UserRole.VIEWER) {
          const headers = {
            cookie: roleCookie,
            "content-type": "application/json",
          };
          const expectedUpdatedAt = new Date().toISOString();
          const orderPath = `/purchase-orders/${randomUUID()}`;
          const send = await request(orderPath + "/send", {
            method: "POST", headers, body: JSON.stringify({ expectedUpdatedAt }),
          });
          const cancel = await request(orderPath + "?" + new URLSearchParams({ expectedUpdatedAt }), {
            method: "DELETE", headers,
          });
          for (const denied of [send, cancel]) {
            assert.equal(denied.status, 403);
            assert.equal(denied.headers.get("x-inventra-purchase-order-transition"), null);
          }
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
      assert.doesNotMatch(cookie ?? "", /;\s*Secure\b/i);
      assert.match(cookie ?? "", /;\s*SameSite=Lax\b/i);
      const adminCookie = cookie!.split(";")[0]!;
      const loginBody = await login.json();
      assert.equal(JSON.stringify(loginBody).includes(passwordHash), false);
      {
        const { eq } = await import("drizzle-orm");
        const { kardex, lots, movementRequests, products, productVariants, warehouses } = await import("../src/server/db/schema");
        const { createMovementRequestSchema } = await import("../src/models/movements/schemas");
        const [product] = await db.insert(products).values({
          companyId: company.id, name: `Transfer test ${marker}`, sku: `transfer-${marker}`,
          hasLots: true,
        }).returning();
        assert.ok(product);
        const [variant] = await db.insert(productVariants).values({
          companyId: company.id, productId: product.id, name: "Estándar", sku: product.sku,
        }).returning();
        assert.ok(variant);
        const [source, destination] = await db.insert(warehouses).values([
          { companyId: company.id, name: `Source ${marker}` },
          { companyId: company.id, name: `Destination ${marker}` },
        ]).returning();
        assert.ok(source && destination);
        const headers = { cookie: adminCookie, "content-type": "application/json" };
        const position = { productId: product.id, variantId: variant.id };
        const post = (path: string, body: object, cookie = adminCookie) => request(path, {
          method: "POST", headers: { ...headers, cookie },
          body: JSON.stringify(body),
        });
        const sourceLots = await db.insert(lots).values(["A", "B"].map((label) => ({
          ...position, companyId: company.id, warehouseId: source.id, lotNumber: `Transfer ${marker} ${label}`,
          initialQuantity: 0, currentQuantity: 0,
        }))).returning();
        const entry = {
          type: "entry", reason: "purchase", warehouseDestinationId: source.id,
          items: sourceLots.map(({ id }) => ({ ...position, lotId: id, quantity: 4 })),
          idempotencyKey: randomUUID(),
        };
        const alternateCase = {
          ...entry,
          warehouseDestinationId: source.id.toUpperCase(),
          items: entry.items.map((item) => ({
            ...item,
            productId: item.productId.toUpperCase(),
            variantId: item.variantId.toUpperCase(),
            lotId: item.lotId.toUpperCase(),
          })),
          idempotencyKey: entry.idempotencyKey.toUpperCase(),
        };
        const [initial, repeatedEntry] = await Promise.all([
          post("/movements", entry),
          post("/movements", alternateCase),
        ]);
        assert.equal(initial.status, 201);
        assert.equal(repeatedEntry.status, 201);
        const initialMovement = await initial.json();
        assert.deepEqual(await repeatedEntry.json(), initialMovement);
        const changedEntry = await post("/movements", { ...entry, notes: "Datos distintos" });
        assert.equal(changedEntry.status, 409);
        assert.equal((await changedEntry.json()).code, "MOVEMENT_KEY_REUSED");
        const { idempotencyKey: legacyKey, ...legacyData } = createMovementRequestSchema.parse(alternateCase);
        assert.ok(legacyKey);
        await db.update(movementRequests)
          .set({ payloadHash: createHash("sha256").update(JSON.stringify(legacyData)).digest("hex") })
          .where(eq(movementRequests.idempotencyKey, legacyKey));
        const legacyReplay = await post("/movements", alternateCase);
        assert.equal(legacyReplay.status, 201);
        assert.deepEqual(await legacyReplay.json(), initialMovement);
        const viewer = roleCookies.get(UserRole.VIEWER);
        const clerk = roleCookies.get(UserRole.CLERK);
        assert.ok(viewer && clerk);
        assert.equal((await post("/movements", entry, viewer)).status, 403);
        const transferData = { ...position, fromWarehouseId: source.id, toWarehouseId: destination.id, quantity: 5 };
        const idempotencyKey = randomUUID();
        const keyedData = { ...transferData, idempotencyKey };
        const [transfer, concurrent] = await Promise.all([
          post("/stocks/transfer", keyedData),
          post("/stocks/transfer", keyedData),
        ]);
        assert.equal(transfer.status, 204);
        assert.equal(await transfer.text(), "");
        assert.equal(transfer.headers.get("x-inventra-transfer-key"), idempotencyKey);
        const location = transfer.headers.get("location");
        assert.ok(location);
        assert.match(location, /^\/api\/v1\/movements\//);
        assert.equal(concurrent.status, 204);
        assert.equal(concurrent.headers.get("location"), location);
        assert.equal(concurrent.headers.get("x-inventra-transfer-key"), idempotencyKey);
        const replay = await post("/stocks/transfer", { ...keyedData, idempotencyKey: idempotencyKey.toUpperCase() });
        assert.equal(replay.status, 204);
        assert.equal(replay.headers.get("location"), location);
        assert.equal(replay.headers.get("x-inventra-transfer-key"), idempotencyKey);
        const different = await post("/stocks/transfer", { ...keyedData, quantity: 1 });
        assert.equal(different.status, 409);
        assert.equal(different.headers.get("x-inventra-transfer-key"), idempotencyKey);
        assert.equal((await different.json()).code, "STOCK_TRANSFER_KEY_REUSED");
        const invalidTransfer = await post("/stocks/transfer", { ...keyedData, quantity: 0 });
        assert.equal(invalidTransfer.status, 422);
        assert.equal(invalidTransfer.headers.get("x-inventra-transfer-key"), null);
        const deniedTransfer = await post("/stocks/transfer", keyedData, viewer);
        assert.equal(deniedTransfer.status, 403);
        assert.equal(deniedTransfer.headers.get("x-inventra-transfer-key"), null);
        const rejectedKey = randomUUID();
        const rejected = await post("/stocks/transfer", { ...transferData, idempotencyKey: rejectedKey });
        assert.equal(rejected.status, 400);
        assert.equal(rejected.headers.get("x-inventra-transfer-key"), rejectedKey);
        const detail = await request(location.slice("/api/v1".length), { headers });
        assert.equal(detail.status, 200);
        const movement = await detail.json();
        assert.equal(movement.type, "transfer");
        assert.equal(movement.warehouseOriginId, source.id);
        assert.equal(movement.warehouseDestinationId, destination.id);
        assert.deepEqual(movement.items.map((item: { variantId: string; quantity: number }) => [item.variantId, item.quantity]).sort(), [
          [variant.id, 1], [variant.id, 4],
        ]);
        const balance = async (warehouseId: string) => {
          const response = await request("/stocks/balance?" + new URLSearchParams({ ...position, warehouseId }), { headers });
          assert.equal(response.status, 200);
          return response.json();
        };
        assert.equal((await balance(source.id)).quantity, 3);
        assert.equal((await balance(destination.id)).quantity, 5);
        const lotBalances = await db.select().from(lots).where(eq(lots.productId, product.id));
        assert.deepEqual(lotBalances.filter(({ warehouseId }) => warehouseId === source.id).map(({ currentQuantity }) => currentQuantity).sort(), [0, 3]);
        assert.deepEqual(lotBalances.filter(({ warehouseId }) => warehouseId === destination.id).map(({ currentQuantity }) => currentQuantity).sort(), [1, 4]);
        const history = await db.select().from(kardex).where(eq(kardex.movementId, movement.id));
        assert.equal(history.filter(({ warehouseId }) => warehouseId === source.id).length, 2);
        assert.equal(history.filter(({ warehouseId }) => warehouseId === destination.id).length, 2);
        const legacy = await post("/stocks/transfer", { ...transferData, quantity: 1 });
        assert.equal(legacy.status, 204);
        assert.equal(legacy.headers.get("x-inventra-transfer-key"), null);
        assert.match(legacy.headers.get("location") ?? "", /^\/api\/v1\/movements\//);
        assert.notEqual(legacy.headers.get("location"), location);

        const exit = {
          type: "exit", reason: "sale", warehouseOriginId: destination.id,
          items: [{ ...position, quantity: 5 }],
          idempotencyKey: randomUUID(),
        };
        const rejectedExit = await post("/movements", { ...exit, items: [{ ...position, quantity: 7 }] });
        assert.equal(rejectedExit.status, 400);
        const firstExit = await post("/movements", exit);
        assert.equal(firstExit.status, 201);
        assert.equal((await balance(destination.id)).transferableQuantity, 1);
        const repeatedExit = await post("/movements", exit);
        assert.equal(repeatedExit.status, 201);
        assert.deepEqual(await repeatedExit.json(), await firstExit.json());
        assert.equal((await balance(destination.id)).transferableQuantity, 1);

        const clerkEntry = await post("/movements", {
          ...entry, items: [{ ...position, lotId: sourceLots[0]!.id, quantity: 1 }],
        }, clerk);
        assert.equal(clerkEntry.status, 201);
        assert.notEqual((await clerkEntry.json()).id, initialMovement.id);
      }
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
      const retiredCreate = await request("/memberships/", {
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
      assert.equal(retiredCreate.status, 404, "direct membership creation route was removed");
      const deniedDelete = await request(`/memberships/${admin.id}`, {
        method: "DELETE",
        headers: { cookie: viewerCookie },
      });
      assert.equal(deniedDelete.status, 403, "viewer cannot delete memberships");
      for (const path of ["/products/bulk", "/product-variants/bulk", "/lots/bulk", "/warehouses/bulk", "/memberships/bulk"]) {
        const denied = await request(path, {
          method: "DELETE",
          headers: { cookie: viewerCookie, "content-type": "application/json" },
          body: JSON.stringify({ ids: [admin.id] }),
        });
        assert.equal(denied.status, 403);
        const invalid = await request(path, {
          method: "DELETE",
          headers: { cookie: adminCookie, "content-type": "application/json" },
          body: JSON.stringify({ ids: [] }),
        });
        assert.equal(invalid.status, 422);
      }
      const deniedBulkMemberships = await request("/memberships/bulk", {
        method: "DELETE",
        headers: { cookie: roleCookies.get(UserRole.MANAGER)!, "content-type": "application/json" },
        body: JSON.stringify({ ids: [admin.id] }),
      });
      assert.equal(deniedBulkMemberships.status, 403, "a manager can read memberships but cannot remove them");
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
      const staleWorkspace = await request("/companies/my-company", {
        method: "PATCH",
        headers: {
          cookie: adminCookie,
          "content-type": "application/json",
          "x-inventra-workspace": `${admin.id}:${otherCompany.id}:${UserRole.ADMIN}`,
        },
        body: JSON.stringify({ name: "Edición desde otra empresa" }),
      });
      assert.equal(staleWorkspace.status, 409);
      assert.equal(staleWorkspace.headers.get("x-inventra-workspace"), "WORKSPACE_CHANGED");
      assert.equal((await staleWorkspace.json()).code, "WORKSPACE_CHANGED");
      const scopedCompany = await request("/companies/my-company", {
        headers: {
          cookie: adminCookie,
          "x-inventra-workspace": `${admin.id}:${company.id}:${UserRole.ADMIN}`,
        },
      });
      assert.equal(scopedCompany.status, 200);
      assert.equal((await scopedCompany.json()).name, company.name);

      const contact = `company-${marker}@example.test`;
      const occupiedEmail = `other-company-${marker}@example.test`;
      const originalRuc = randomInt(10_000_000_000, 99_999_999_999);
      const occupiedRuc = String(originalRuc + 1);
      await client.query("update companies set email = $1, ruc = $2 where id = $3", [occupiedEmail, occupiedRuc, otherCompany.id]);
      const updateCompany = (data: Record<string, string>) => request("/companies/my-company", {
        method: "PATCH",
        headers: { cookie: adminCookie, "content-type": "application/json" },
        body: JSON.stringify(data),
      });
      const savedContact = await updateCompany({ email: ` ${contact} `, ruc: String(originalRuc), description: " Texto de prueba " });
      assert.equal(savedContact.status, 200);
      assert.equal((await savedContact.json()).email, contact);
      const duplicateEmail = await updateCompany({ email: occupiedEmail, description: "Debe seguir intacta" });
      assert.equal(duplicateEmail.status, 400);
      assert.match((await duplicateEmail.json()).message, /correo.*en uso/);
      const duplicateRuc = await updateCompany({ ruc: occupiedRuc });
      assert.equal(duplicateRuc.status, 400);
      assert.match((await duplicateRuc.json()).message, /ese RUC/);
      const clearedContact = await updateCompany({ email: " ", ruc: "" });
      assert.equal(clearedContact.status, 200);
      const savedCompany = await clearedContact.json();
      assert.equal(savedCompany.email, null);
      assert.equal(savedCompany.ruc, null);
      assert.equal(savedCompany.description, "Texto de prueba");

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
      const allowedSwitch = await request(
        "/auth/switch-company",
        {
          method: "POST",
          headers: { cookie: viewerCookie, "content-type": "application/json" },
          body: JSON.stringify({ companyId: otherCompany.id }),
        },
        "https://localhost"
      );
      assert.equal(allowedSwitch.status, 200, "can select an active membership");
      assert.deepEqual(await allowedSwitch.json(), {
        companyId: otherCompany.id,
        role: UserRole.VIEWER,
        userId: viewer.id,
      });
      assert.match(allowedSwitch.headers.get("set-cookie") ?? "", /;\s*Secure\b/i);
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
      const firstCompanyName = `Primera empresa ${marker}`;
      const createFirstCompany = () => request("/companies/onboarding", {
        method: "POST",
        headers: { cookie: onboardingCookie, "content-type": "application/json" },
        body: JSON.stringify({ name: firstCompanyName, country: "PE" }),
      });
      const attempts = await Promise.all([createFirstCompany(), createFirstCompany()]);
      assert.deepEqual(attempts.map(({ status }) => status).sort(), [201, 409]);
      const existing = await attempts.find(({ status }) => status === 409)!.json();
      assert.equal(existing.code, "ONBOARDING_COMPANY_AVAILABLE");
      const firstCompany = await attempts.find(({ status }) => status === 201)!.json();
      const accountCompanies = await request("/auth/my-companies", {
        headers: { cookie: onboardingCookie },
      });
      assert.deepEqual((await accountCompanies.json()).map(({ companyId }: { companyId: string }) => companyId), [firstCompany.id]);
      assert.equal((await client.query("select id from companies where name = $1", [firstCompanyName])).rowCount, 1);
      const creationAudit = await client.query(
        "select entity_type from audit_events where company_id = $1 and actor_id = $2 and action = 'create' order by entity_type",
        [firstCompany.id, noCompany[0]!.id]
      );
      assert.deepEqual(creationAudit.rows.map(({ entity_type }) => entity_type), ["companies", "memberships"]);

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

      const resetToken = await resetTokenFor(admin.id);
      const resetResults = await Promise.allSettled([
        AuthService.resetPassword({
          token: resetToken!,
          password: "new-password-1",
        }, "127.0.0.10"),
        AuthService.resetPassword({
          token: resetToken!,
          password: "new-password-2",
        }, "127.0.0.10"),
      ]);
      assert.equal(
        resetResults.filter((result) => result.status === "fulfilled").length,
        1,
        "exactly one concurrent reset may consume the token"
      );
      const winningAttempt = resetResults.findIndex(
        (result) => result.status === "fulfilled"
      );
      const concurrentPassword = await db
        .select({ password: users.password })
        .from(users)
        .where((await import("drizzle-orm")).eq(users.id, admin.id))
        .then(([row]) => row!.password);
      assert.equal(
        await compare(`new-password-${winningAttempt + 1}`, concurrentPassword),
        true,
        "the successful concurrent reset's password must be stored"
      );
      assert.equal(
        await compare(`new-password-${2 - winningAttempt}`, concurrentPassword),
        false,
        "the losing concurrent reset must not overwrite the successful password"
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
      const newPassword = `new-password-${winningAttempt + 1}`;
      const newLogin = await request("/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: admin.email, password: newPassword }),
      });
      assert.equal(newLogin.status, 200, "new password allows login after reset");
      const newCookie = newLogin.headers.get("set-cookie")!.split(";")[0]!;
      assert.equal((await request("/auth/me", { headers: { cookie: newCookie } })).status, 200);

      const resetBaseline = await db
        .select({ password: users.password, sessionVersion: users.sessionVersion })
        .from(users)
        .where((await import("drizzle-orm")).eq(users.id, admin.id))
        .then(([row]) => row!);
      const repeatedToken = await resetTokenFor(admin.id);
      await AuthService.resetPassword({ token: repeatedToken, password: "single-use-password" }, "127.0.0.10");
      await assert.rejects(
        AuthService.resetPassword({ token: repeatedToken, password: "must-not-be-written" }, "127.0.0.10"),
        /Token inválido o expirado/
      );
      const afterRepeated = await db.select().from(users).where((await import("drizzle-orm")).eq(users.id, admin.id)).then(([row]) => row!);
      assert.equal(afterRepeated.resetPasswordToken, null);
      assert.equal(afterRepeated.sessionVersion, resetBaseline.sessionVersion + 1);
      assert.equal(await compare("single-use-password", afterRepeated.password), true);

      const invalidToken = await resetTokenFor(admin.id);
      await db.update(users).set({ resetPasswordExpires: new Date(Date.now() - 1000) }).where((await import("drizzle-orm")).eq(users.id, admin.id));
      const beforeExpired = await db.select().from(users).where((await import("drizzle-orm")).eq(users.id, admin.id)).then(([row]) => row!);
      await assert.rejects(AuthService.resetPassword({ token: invalidToken, password: "expired-must-not-write" }, "127.0.0.10"), /Token inválido o expirado/);
      const afterExpired = await db.select().from(users).where((await import("drizzle-orm")).eq(users.id, admin.id)).then(([row]) => row!);
      assert.equal(afterExpired.password, beforeExpired.password);
      assert.equal(afterExpired.resetPasswordToken, beforeExpired.resetPasswordToken);
      assert.equal(afterExpired.sessionVersion, beforeExpired.sessionVersion);

      await db.update(users).set({ resetPasswordExpires: new Date(Date.now() + 60_000) }).where((await import("drizzle-orm")).eq(users.id, admin.id));
      const beforeTampered = await db.select().from(users).where((await import("drizzle-orm")).eq(users.id, admin.id)).then(([row]) => row!);
      await assert.rejects(AuthService.resetPassword({ token: `${invalidToken}tampered`, password: "tampered-must-not-write" }, "127.0.0.10"), /Token inválido o expirado/);
      const afterTampered = await db.select().from(users).where((await import("drizzle-orm")).eq(users.id, admin.id)).then(([row]) => row!);
      assert.equal(afterTampered.password, beforeTampered.password);
      assert.equal(afterTampered.resetPasswordToken, beforeTampered.resetPasswordToken);
      assert.equal(afterTampered.sessionVersion, beforeTampered.sessionVersion);

      const bcryptModule = await import("bcryptjs");
      const originalBcryptHash = bcryptModule.default.hash;
      let resetHashCalls = 0;
      bcryptModule.default.hash = ((...args: Parameters<typeof originalBcryptHash>) => {
        resetHashCalls++;
        return originalBcryptHash(...args);
      }) as typeof originalBcryptHash;
      try {
        await assert.rejects(
          AuthService.resetPassword({ token: "invalid-token", password: "invalid-password" }, null),
          /Token inválido o expirado/
        );
        assert.equal(resetHashCalls, 0, "an untrusted IP fails before password hashing");
        const invalidAttempts = await Promise.allSettled(
          Array.from({ length: 25 }, () =>
            AuthService.resetPassword(
              { token: "invalid-token", password: "invalid-password" },
              "127.0.0.11"
            )
          )
        );
        assert.equal(invalidAttempts.filter((result) => result.status === "rejected").length, 25);
        assert.deepEqual(
          new Set(invalidAttempts.map((result) =>
            result.status === "rejected" ? result.reason.message : "unexpected success"
          )),
          new Set(["Token inválido o expirado"]),
          "invalid tokens and rate-limited validations expose the same error"
        );
        assert.equal(resetHashCalls, 20, "reset rate limiting stops bcrypt after twenty validations");
      } finally {
        bcryptModule.default.hash = originalBcryptHash;
      }
      assert.equal(await countRateEvents(recoveryRateKey("reset-ip", "127.0.0.11")), 20);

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

      if (process.env.SKIP_MIGRATION_INTEGRATION !== "1") {
        // Verify migration behavior only when explicitly requested.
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
      }
    } finally {
      await integrationDb?.$client.end();
      await client.end();
      await new Promise<void>((resolve) => smtp.close(() => resolve()));
      await rm(certificateDirectory, { recursive: true, force: true });
    }
  }
);
