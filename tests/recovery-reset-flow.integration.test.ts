import assert from "node:assert/strict";
import { type ChildProcess,execFileSync, spawn } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { cp, mkdtemp, readFile, rm, symlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

const databaseUrl = process.env.RECOVERY_RESET_FLOW_DATABASE_URL;
const enabled = process.env.RECOVERY_RESET_FLOW_ALLOW_DISPOSABLE_DB === "1";

test(
  "Next SMTP reset link completes, survives refresh, expires, and remains single-use",
  {
    skip:
      !enabled || !databaseUrl
        ? "Set the disposable recovery reset-flow database guards"
        : false,
    timeout: 600_000,
  },
  async () => {
    const database = new URL(databaseUrl!);
    assert.ok(["127.0.0.1", "localhost", "::1"].includes(database.hostname));
    assert.match(database.pathname, /^\/recovery_reset_flow_[0-9a-f]{12}$/);
    const marker = randomUUID().replaceAll("-", "").slice(0, 12);
    const directory = await mkdtemp(join(tmpdir(), "inventra-reset-flow-"));
    const certDirectory = await mkdtemp(join(tmpdir(), "inventra-reset-cert-"));
    const { Client } = await import("pg");
    const client = new Client({ connectionString: databaseUrl! });
    let smtp: import("smtp-server").SMTPServer | undefined;
    let next: ChildProcess | undefined;
    try {
      const keyPath = join(certDirectory, "key.pem");
      const certPath = join(certDirectory, "cert.pem");
      execFileSync("openssl", [
        "req",
        "-x509",
        "-newkey",
        "rsa:2048",
        "-nodes",
        "-keyout",
        keyPath,
        "-out",
        certPath,
        "-days",
        "1",
        "-subj",
        "/CN=localhost",
        "-addext",
        "subjectAltName=DNS:localhost,IP:127.0.0.1",
      ]);
      const [key, certificate, { SMTPServer }] = await Promise.all([
        readFile(keyPath, "utf8"),
        readFile(certPath, "utf8"),
        import("smtp-server"),
      ]);
      const messages: string[] = [];
      smtp = new SMTPServer({
        key,
        cert: certificate,
        authOptional: false,
        onAuth(auth, _session, callback) {
          callback(
            auth.username === "recovery-test" && auth.password === "local-only"
              ? null
              : new Error("SMTP authentication rejected"),
            { user: auth.username }
          );
        },
        onData(stream, _session, callback) {
          const chunks: Buffer[] = [];
          stream.on("data", (chunk: Buffer) => chunks.push(chunk));
          stream.on("end", () => {
            messages.push(Buffer.concat(chunks).toString("utf8"));
            callback(null, "accepted");
          });
        },
      });
      await new Promise<void>((resolve, reject) => {
        smtp!.once("error", reject);
        smtp!.listen(0, "127.0.0.1", resolve);
      });
      await client.connect();
      const tables = await client.query(
        "select table_name from information_schema.tables where table_schema = 'public' and table_type = 'BASE TABLE'"
      );
      assert.equal(
        tables.rowCount,
        0,
        "Refusing to bootstrap a non-empty test database"
      );

      const env: NodeJS.ProcessEnv = {
        ...process.env,
        NODE_ENV: "development" as const,
        DATABASE_URL: databaseUrl!,
        JWT_SECRET: "recovery-reset-flow-only-secret",
        COOKIE_SECURE: "false",
        NEXT_PUBLIC_API_URL: "http://127.0.0.1",
        SMTP_HOST: "localhost",
        SMTP_PORT: String((smtp.server.address() as { port: number }).port),
        SMTP_USER: "recovery-test",
        SMTP_PASS: "local-only",
        SMTP_FROM: "Recovery Flow <no-reply@example.test>",
        SMTP_TLS_CA: certificate,
        TRUSTED_PROXY_IP_HEADER: "x-recovery-flow-ip",
        NEXT_TELEMETRY_DISABLED: "1",
      };
      const exported = execFileSync(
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
      await client.query(exported);

      for (const entry of [
        "src",
        "public",
        "package.json",
        "tsconfig.json",
        "next.config.mjs",
        "postcss.config.mjs",
        "components.json",
      ])
        await cp(entry, join(directory, entry), { recursive: true });
      await symlink(
        join(process.cwd(), "node_modules"),
        join(directory, "node_modules"),
        "dir"
      );

      const portProbe = (await import("node:net")).createServer();
      await new Promise<void>((resolve, reject) =>
        portProbe.once("error", reject).listen(0, "127.0.0.1", resolve)
      );
      const port = (portProbe.address() as { port: number }).port;
      await new Promise<void>((resolve) => portProbe.close(() => resolve()));
      const baseUrl = `http://127.0.0.1:${port}`;
      env.NEXT_PUBLIC_API_URL = baseUrl;
      env.APP_URL = baseUrl;

      const nextBin = join(directory, "node_modules/.bin/next");
      const nextProcess = spawn(
        nextBin,
        ["dev", "--webpack", "--hostname", "127.0.0.1", "--port", String(port)],
        { cwd: directory, env, stdio: "ignore" }
      );
      next = nextProcess;
      const deadline = Date.now() + 90_000;
      let ready = false;
      while (!ready && Date.now() < deadline) {
        if (nextProcess.exitCode !== null)
          assert.fail(`Next exited: ${nextProcess.exitCode}`);
        try {
          const response = await fetch(`${baseUrl}/restablecer-contrasena`);
          ready = response.status === 200;
        } catch {
          await new Promise((resolve) => setTimeout(resolve, 200));
        }
      }
      assert.ok(ready, "Next reset page did not become ready");

      const emailOne = `reset-${marker}@example.test`;
      const emailExpired = `expired-${marker}@example.test`;
      await client.query(
        "insert into users (name, paternal_last_name, maternal_last_name, email, password) values ($1,$2,$3,$4,$5),($1,$2,$3,$6,$5)",
        [
          "Recovery",
          "Flow",
          "Test",
          emailOne,
          "before-reset-password",
          emailExpired,
        ]
      );
      const { hash } = await import("bcryptjs");
      await client.query(
        "update users set password=$1 where email in ($2, $3)",
        [await hash("before-reset-password", 4), emailOne, emailExpired]
      );
      const [company] = (await client.query(
        "insert into companies (name, country) values ($1, 'PE') returning id",
        [`Session revocation ${marker}`]
      )).rows;
      const [user] = (await client.query(
        "select id from users where email=$1",
        [emailOne]
      )).rows;
      await client.query(
        "insert into memberships (user_id, company_id, role) values ($1, $2, 'admin')",
        [user.id, company.id]
      );
      const login = async (email: string) => {
        const response = await fetch(`${baseUrl}/api/v1/auth/login`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ email, password: "before-reset-password" }),
        });
        assert.equal(response.status, 200);
        const cookie = response.headers
          .getSetCookie()
          .find((value) => value.startsWith("session="));
        assert.ok(cookie, "successful login sets an authenticated session cookie");
        return cookie.split(";", 1)[0]!;
      };
      const onboardingCookie = await login(emailExpired);
      const onboardingOptions = { headers: { cookie: onboardingCookie }, redirect: "manual" } as const;
      const companySelection = await fetch(`${baseUrl}/seleccionar-empresa`, onboardingOptions);
      assert.equal(companySelection.status, 307, "an account without memberships is sent to company creation");
      const onboardingTarget = companySelection.headers.get("location");
      assert.ok(onboardingTarget);
      assert.equal(new URL(onboardingTarget, baseUrl).pathname, "/crear-empresa");
      const companyCreation = await fetch(`${baseUrl}/crear-empresa`, onboardingOptions);
      assert.equal(companyCreation.status, 200, "company creation is available without a membership");
      const sessionCookie = await login(emailOne);
      const dashboardBeforeReset = await fetch(`${baseUrl}/dashboard`, {
        headers: { cookie: sessionCookie },
        redirect: "manual",
      });
      assert.equal(dashboardBeforeReset.status, 200);
      let messageIndex = 0;
      const requestResetLink = async (email: string, ip: string) => {
        const response = await fetch(`${baseUrl}/api/v1/auth/forgot-password`, {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-recovery-flow-ip": ip,
          },
          body: JSON.stringify({ email }),
        });
        assert.equal(response.status, 200);
        const expectedIndex = messageIndex + 1;
        const sendDeadline = Date.now() + 15_000;
        while (messages.length < expectedIndex && Date.now() < sendDeadline)
          await new Promise((resolve) => setTimeout(resolve, 25));
        assert.equal(
          messages.length,
          expectedIndex,
          "Next after() did not deliver the SMTP message"
        );
        const encoded = messages[messageIndex++]!.replace(/=\r\n/g, "").replace(
          /=3D/g,
          "="
        );
        const link = encoded.match(
          /https?:\/\/[^\s<>\"]+\/restablecer-contrasena\?token=[a-f0-9]{64}/
        )?.[0];
        assert.ok(
          link,
          "SMTP body includes the known reset URL and raw token only in the mailbox"
        );
        return { url: link, token: new URL(link).searchParams.get("token")! };
      };
      const handoff = async (url: string) => {
        const response = await fetch(url, { redirect: "manual" });
        assert.equal(response.status, 307);
        assert.equal(
          response.headers.get("location"),
          "/restablecer-contrasena?recovery=1"
        );
        const cookie = response.headers
          .getSetCookie()
          .find((value) => value.startsWith("recovery_reset_token="));
        assert.ok(cookie);
        assert.match(cookie, /HttpOnly/);
        assert.match(cookie, /SameSite=lax/i);
        const cookiePair = cookie.split(";", 1)[0]!;
        const landing = await fetch(
          new URL(response.headers.get("location")!, baseUrl),
          {
            headers: { cookie: cookiePair },
          }
        );
        assert.equal(landing.status, 200);
        assert.doesNotMatch(await landing.text(), /[a-f0-9]{64}/);
        const refresh = await fetch(
          new URL(response.headers.get("location")!, baseUrl),
          {
            headers: { cookie: cookiePair },
          }
        );
        assert.equal(refresh.status, 200);
        return cookiePair;
      };
      const submit = (cookie: string, password: string, ip: string) =>
        fetch(`${baseUrl}/restablecer-contrasena/submit`, {
          method: "POST",
          headers: {
            origin: baseUrl,
            "sec-fetch-site": "same-origin",
            "content-type": "application/json",
            cookie,
            "x-recovery-flow-ip": ip,
          },
          body: JSON.stringify({ password }),
        });

      const validLink = await requestResetLink(emailOne, "127.0.0.20");
      const validCookie = await handoff(validLink.url);
      const successfulReset = await submit(
        validCookie,
        "new-password-flow",
        "127.0.0.21"
      );
      assert.equal(successfulReset.status, 200);
      assert.equal((await successfulReset.json()).code, "PASSWORD_UPDATED");
      const revokedDashboard = await fetch(`${baseUrl}/dashboard`, {
        headers: { cookie: sessionCookie },
        redirect: "manual",
      });
      assert.equal(revokedDashboard.status, 307);
      assert.equal(
        new URL(revokedDashboard.headers.get("location")!, baseUrl).pathname,
        "/iniciar-sesion"
      );
      const staleLoginPage = await fetch(`${baseUrl}/iniciar-sesion`, {
        headers: { cookie: sessionCookie },
        redirect: "manual",
      });
      assert.equal(staleLoginPage.status, 200);
      assert.equal(staleLoginPage.headers.get("location"), null);
      assert.match(
        successfulReset.headers.get("set-cookie") ?? "",
        /Max-Age=0/
      );
      const { compare } = await import("bcryptjs");
      const resetRow = await client.query(
        "select password, reset_password_token, reset_password_expires from users where email=$1",
        [emailOne]
      );
      assert.equal(
        await compare("new-password-flow", resetRow.rows[0].password),
        true
      );
      assert.equal(resetRow.rows[0].reset_password_token, null);
      assert.equal(resetRow.rows[0].reset_password_expires, null);
      const singleUse = await submit(
        validCookie,
        "second-password-flow",
        "127.0.0.22"
      );
      assert.equal(singleUse.status, 400);
      assert.match(singleUse.headers.get("set-cookie") ?? "", /Max-Age=0/);
      assert.equal(
        (
          await client.query("select password from users where email=$1", [
            emailOne,
          ])
        ).rows[0].password,
        resetRow.rows[0].password
      );

      const expiredLink = await requestResetLink(emailExpired, "127.0.0.23");
      await client.query(
        "update users set reset_password_expires = now() - interval '1 second' where email=$1 and reset_password_token=$2",
        [
          emailExpired,
          createHash("sha256").update(expiredLink.token).digest("hex"),
        ]
      );
      const expiredCookie = await handoff(expiredLink.url);
      const expiredReset = await submit(
        expiredCookie,
        "expired-password-flow",
        "127.0.0.24"
      );
      assert.equal(expiredReset.status, 400);
      assert.match(expiredReset.headers.get("set-cookie") ?? "", /Max-Age=0/);
      assert.equal(
        await compare(
          "before-reset-password",
          (
            await client.query("select password from users where email=$1", [
              emailExpired,
            ])
          ).rows[0].password
        ),
        true
      );
    } finally {
      if (next && next.exitCode === null && next.signalCode === null) {
        next.kill("SIGTERM");
        await new Promise<void>((resolve) =>
          next!.once("exit", () => resolve())
        );
      }
      await client.end().catch(() => undefined);
      if (smtp?.server.listening)
        await new Promise<void>((resolve) => smtp!.close(() => resolve()));
      await Promise.all([
        rm(directory, { recursive: true, force: true }),
        rm(certDirectory, { recursive: true, force: true }),
      ]);
    }
  }
);
