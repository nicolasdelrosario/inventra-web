import assert from "node:assert/strict";
import { type ChildProcess, execFileSync, spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { cp, mkdtemp, readFile, rm, symlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

const databaseUrl = process.env.TEST_RECOVERY_HTTP_DATABASE_URL ?? process.env.TEST_DATABASE_URL;
const enabled = process.env.RECOVERY_HTTP_ALLOW_DISPOSABLE_DB === "1";

test(
  "auth rate limits and case-insensitive identity are shared and generic",
  {
    skip:
      !enabled || !databaseUrl
        ? "Set TEST_RECOVERY_HTTP_DATABASE_URL and RECOVERY_HTTP_ALLOW_DISPOSABLE_DB for the recovery HTTP test"
        : false,
    timeout: 600_000,
  },
  async () => {
    const target = new URL(databaseUrl!);
    assert.ok(
      ["127.0.0.1", "localhost", "::1"].includes(target.hostname),
      "The recovery HTTP integration database must use loopback"
    );
    assert.match(
      target.pathname,
      /^\/recovery_http_[0-9a-f]{12}$/,
      "Use a uniquely named disposable database"
    );
    assert.equal(
      process.env.INTEGRATION_ALLOW_SCHEMA_RESET,
      "1",
      "Set INTEGRATION_ALLOW_SCHEMA_RESET=1 for an empty disposable database"
    );

    const directory = await mkdtemp(join(tmpdir(), "inventra-recovery-http-"));
    const certificateDirectory = await mkdtemp(
      join(tmpdir(), "inventra-recovery-cert-")
    );
    let smtp: import("smtp-server").SMTPServer | undefined;
    let next: ChildProcess | undefined;
    let client: import("pg").Client | undefined;
    try {
      const keyPath = join(certificateDirectory, "key.pem");
      const certificatePath = join(certificateDirectory, "cert.pem");
      execFileSync("openssl", [
        "req",
        "-x509",
        "-newkey",
        "rsa:2048",
        "-nodes",
        "-keyout",
        keyPath,
        "-out",
        certificatePath,
        "-days",
        "1",
        "-subj",
        "/CN=localhost",
        "-addext",
        "subjectAltName=DNS:localhost,IP:127.0.0.1",
      ]);
      const [certificate, key, { SMTPServer }] = await Promise.all([
        readFile(certificatePath, "utf8"),
        readFile(keyPath, "utf8"),
        import("smtp-server"),
      ]);

      let acceptedMessages = 0;
      let rejectedMessages = 0;
      let rejectNextMail = false;
      smtp = new SMTPServer({
        key,
        cert: certificate,
        authOptional: false,
        onAuth(auth, _session, callback) {
          callback(
            auth.username === "recovery-test" &&
              auth.password === "disposable-only"
              ? null
              : new Error("SMTP auth rejected"),
            { user: auth.username }
          );
        },
        onData(stream, _session, callback) {
          stream.resume();
          stream.on("end", () => {
            const fail = rejectNextMail;
            rejectNextMail = false;
            callback(
              fail ? new Error("disposable SMTP rejection") : null,
              "accepted"
            );
            if (fail) rejectedMessages++;
            else acceptedMessages++;
          });
        },
      });
      await new Promise<void>((resolve, reject) => {
        smtp!.once("error", reject);
        smtp!.listen(0, "127.0.0.1", resolve);
      });
      const smtpPort = (smtp.server.address() as { port: number }).port;

      const env = {
        ...process.env,
        NODE_ENV: "production" as const,
        DATABASE_URL: databaseUrl!,
        JWT_SECRET: "recovery-http-test-only-secret",
        COOKIE_SECURE: "false",
        NEXT_PUBLIC_API_URL: "http://localhost:3000",
        SMTP_HOST: "localhost",
        SMTP_PORT: String(smtpPort),
        SMTP_USER: "recovery-test",
        SMTP_PASS: "disposable-only",
        SMTP_FROM: "Recovery Test <no-reply@example.test>",
        SMTP_TLS_CA: certificate,
        APP_URL: "https://inventra.example.test",
        // This bypasses ingress; deployment must strip/overwrite client-supplied values.
        TRUSTED_PROXY_IP_HEADER: "x-recovery-test-ip",
        NEXT_TELEMETRY_DISABLED: "1",
      };

      const { Client } = await import("pg");
      client = new Client({ connectionString: databaseUrl! });
      await client.connect();
      const existingTables = await client.query(
        "select table_name from information_schema.tables where table_schema = 'public' and table_type = 'BASE TABLE'"
      );
      assert.equal(
        existingTables.rowCount,
        0,
        "Refusing to reset a non-empty disposable database"
      );
      const exportedSchema = execFileSync(
        "./node_modules/.bin/drizzle-kit",
        [
          "export",
          "--dialect",
          "postgresql",
          "--schema",
          "./src/server/db/schema.ts",
        ],
        { encoding: "utf8", env }
      );
      await client.query(exportedSchema);

      const marker = randomUUID().replaceAll("-", "").slice(0, 12);
      const knownEmail = `known-${marker}@example.test`;
      await client.query(
        "insert into users (name, paternal_last_name, maternal_last_name, email, password) values ($1, $2, $3, $4, $5)",
        [
          "Recovery",
          "HTTP",
          "Test",
          knownEmail,
          await (await import("bcryptjs")).default.hash("known-password", 4),
        ]
      );

      for (const entry of [
        "src",
        "public",
        "package.json",
        "tsconfig.json",
        "next.config.mjs",
        "postcss.config.mjs",
        "components.json",
      ]) {
        await cp(entry, join(directory, entry), { recursive: true });
      }
      await symlink(
        join(process.cwd(), "node_modules"),
        join(directory, "node_modules"),
        "dir"
      );
      const nextBin = join(directory, "node_modules/.bin/next");
      execFileSync(nextBin, ["build", "--webpack"], {
        cwd: directory,
        env,
        stdio: "inherit",
      });
      const portProbe = (await import("node:net")).createServer();
      await new Promise<void>((resolve, reject) =>
        portProbe.once("error", reject).listen(0, "127.0.0.1", resolve)
      );
      const port = (portProbe.address() as { port: number }).port;
      await new Promise<void>((resolve) => portProbe.close(() => resolve()));

      const nextProcess = spawn(
        nextBin,
        ["start", "--hostname", "127.0.0.1", "--port", String(port)],
        {
          cwd: directory,
          env,
          stdio: "ignore",
        }
      );
      next = nextProcess;
      const baseUrl = `http://127.0.0.1:${port}`;
      const request = (email: string, ip?: string) =>
        fetch(`${baseUrl}/api/v1/auth/forgot-password`, {
          method: "POST",
          headers: {
            "content-type": "application/json",
            ...(ip === undefined ? {} : { "x-recovery-test-ip": ip }),
          },
          body: JSON.stringify({ email }),
        });
      const login = (email: string, password: string, ip: string) =>
        fetch(`${baseUrl}/api/v1/auth/login`, {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-recovery-test-ip": ip,
            // Arbitrary forwarding headers must not override the configured source.
            "x-forwarded-for": "203.0.113.200",
          },
          body: JSON.stringify({ email, password }),
        });
      const responseShape = async (response: Response) => ({
        status: response.status,
        contentType: response.headers.get("content-type"),
        body: await response.text(),
      });
      const readyBy = Date.now() + 60_000;
      let ready = false;
      let readinessResponse:
        | Awaited<ReturnType<typeof responseShape>>
        | undefined;
      while (Date.now() < readyBy) {
        if (nextProcess.exitCode !== null)
          assert.fail(
            `Next exited before becoming ready (code ${nextProcess.exitCode})`
          );
        try {
          const response = await request(`readiness-${marker}@example.test`);
          if (response.status === 200) {
            readinessResponse = await responseShape(response);
            ready = true;
            break;
          }
        } catch {
          // Retry until the actual recovery route is serving requests.
        }
        await new Promise((resolve) => setTimeout(resolve, 200));
      }
      assert.ok(
        ready,
        "Next recovery endpoint did not become ready before the deadline"
      );

      assert.equal(
        (await fetch(`${baseUrl}/api/v1/auth/create-account`, { method: "POST" })).status,
        404,
        "public account creation stays closed"
      );
      const pairIp = "198.51.100.20";
      for (let attempt = 0; attempt < 4; attempt++)
        assert.equal(
          (await login(knownEmail.toUpperCase(), "wrong-password", pairIp)).status,
          400
        );
      assert.equal(
        (await login(knownEmail.toUpperCase(), "known-password", pairIp)).status,
        200,
        "mixed-case login resolves the same account and does not reset failures"
      );
      assert.equal(
        (await login(knownEmail, "wrong-password", pairIp)).status,
        400,
        "the fifth failed attempt is recorded"
      );
      const blockedLogin = await login(knownEmail, "wrong-password", pairIp);
      assert.equal(blockedLogin.status, 429);
      const retryAfter = Number(blockedLogin.headers.get("retry-after"));
      assert.ok(retryAfter > 0);
      const blockedAgain = await login(knownEmail, "known-password", pairIp);
      assert.equal(blockedAgain.status, 429, "a correct password does not bypass the quota");
      assert.ok(Number(blockedAgain.headers.get("retry-after")) <= retryAfter);
      assert.match(await blockedAgain.text(), /Demasiados intentos/);

      const concurrentAttempts = await Promise.all(
        Array.from({ length: 10 }, () =>
          login(`parallel-${marker}@example.test`, "wrong-password", "198.51.100.22")
        )
      );
      assert.equal(
        concurrentAttempts.filter(({ status }) => status === 400).length,
        5,
        "concurrent failed logins consume exactly five pair quota slots"
      );
      assert.equal(
        concurrentAttempts.filter(({ status }) => status === 429).length,
        5,
        "concurrent over-limit logins are rejected without consuming slots"
      );

      const ipWide = "198.51.100.21";
      for (let attempt = 0; attempt < 50; attempt++) {
        const response = await login(
          `unknown-${attempt}-${marker}@example.test`,
          "wrong-password",
          ipWide
        );
        assert.equal(response.status, 400);
      }
      assert.equal(
        (await login(`another-${marker}@example.test`, "wrong-password", ipWide)).status,
        429,
        "the IP-wide counter spans distinct email identities"
      );

      const collisionEmail = `collision-${marker}@example.test`;
      const collisionPassword = await (await import("bcryptjs")).default.hash(
        "collision-password",
        4
      );
      await client.query(
        "insert into users (name, paternal_last_name, maternal_last_name, email, password) values ($1, $2, $3, $4, $5), ($1, $2, $3, $6, $5)",
        ["Collision", "HTTP", "Test", collisionEmail, collisionPassword, collisionEmail.toUpperCase()]
      );
      assert.equal(
        (await login(collisionEmail.toUpperCase(), "collision-password", "198.51.100.23")).status,
        400,
        "ambiguous case-colliding identities are not selected arbitrarily"
      );
      assert.equal(
        (await request(collisionEmail.toUpperCase(), "198.51.100.31")).status,
        200
      );
      const collisionState = await client.query(
        "select reset_password_token from users where lower(email) = $1",
        [collisionEmail]
      );
      assert.equal(collisionState.rowCount, 2);
      assert.ok(collisionState.rows.every(({ reset_password_token }) => reset_password_token === null));

      assert.ok(readinessResponse);

      const waitForDelivery = async (
        outcome: "accepted" | "rejected",
        count: number
      ) => {
        const deadline = Date.now() + 10_000;
        const currentCount = () =>
          outcome === "accepted" ? acceptedMessages : rejectedMessages;
        while (currentCount() < count && Date.now() < deadline)
          await new Promise((resolve) => setTimeout(resolve, 25));
        assert.equal(
          currentCount(),
          count,
          `Next after() did not record SMTP ${outcome}`
        );
      };
      const assertNoDelivery = async (before: [number, number]) => {
        await new Promise((resolve) => setTimeout(resolve, 300));
        assert.deepEqual(
          [acceptedMessages, rejectedMessages],
          before,
          "Request without one valid trusted IP must not deliver SMTP"
        );
      };

      await assertNoDelivery([0, 0]);
      const knownResponse = await request(knownEmail.toUpperCase(), "127.0.0.10");
      await waitForDelivery("accepted", 1);
      const expected = await responseShape(knownResponse);
      assert.equal(expected.status, 200);
      assert.match(expected.contentType ?? "", /^application\/json/);
      assert.deepEqual(readinessResponse, expected);

      assert.deepEqual(
        await responseShape(
          await request(`missing-${marker}@example.test`, "127.0.0.11")
        ),
        expected
      );

      const noIpDeliveryCount: [number, number] = [
        acceptedMessages,
        rejectedMessages,
      ];
      for (const ip of [undefined, "not-an-ip", "127.0.0.1, 127.0.0.2"]) {
        assert.deepEqual(
          await responseShape(await request(knownEmail, ip)),
          expected
        );
      }
      await assertNoDelivery(noIpDeliveryCount);

      rejectNextMail = true;
      const rejectedResponse = await request(knownEmail, "127.0.0.12");
      await waitForDelivery("rejected", 1);
      assert.deepEqual(await responseShape(rejectedResponse), expected);

      const limitedEmail = `limited-${marker}@example.test`;
      await client.query(
        "insert into users (name, paternal_last_name, maternal_last_name, email, password) values ($1, $2, $3, $4, $5)",
        ["Recovery", "HTTP", "Test", limitedEmail, "not-used-for-login"]
      );
      const acceptedBeforeLimit = acceptedMessages;
      for (let i = 0; i < 6; i++) {
        assert.deepEqual(
          await responseShape(await request(limitedEmail, "127.0.0.13")),
          expected
        );
      }
      await new Promise((resolve) => setTimeout(resolve, 1_000));
      assert.ok(
        acceptedMessages > acceptedBeforeLimit,
        "The trusted test IP header must allow an initial recovery email"
      );
      assert.ok(
        acceptedMessages < acceptedBeforeLimit + 6,
        "The configured account/IP limiter must throttle repeated requests"
      );
    } finally {
      const nextProcess = next;
      if (
        nextProcess &&
        nextProcess.exitCode === null &&
        nextProcess.signalCode === null
      ) {
        const exited = new Promise<void>((resolve) =>
          nextProcess.once("exit", () => resolve())
        );
        nextProcess.kill("SIGTERM");
        let timeout: NodeJS.Timeout | undefined;
        const graceful = await Promise.race([
          exited.then(() => true),
          new Promise<boolean>((resolve) => {
            timeout = setTimeout(() => resolve(false), 5_000);
          }),
        ]);
        if (timeout) clearTimeout(timeout);
        if (!graceful) {
          if (
            nextProcess.exitCode === null &&
            nextProcess.signalCode === null
          ) {
            nextProcess.kill("SIGKILL");
          }
          await exited;
        }
      }
      await client?.end().catch(() => undefined);
      if (smtp?.server.listening)
        await new Promise<void>((resolve) => smtp!.close(() => resolve()));
      await Promise.all([
        rm(directory, { recursive: true, force: true }),
        rm(certificateDirectory, { recursive: true, force: true }),
      ]);
    }
  }
);
