import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import { UserRole } from "../src/core/constants";

const databaseUrl = process.env.TEST_MEMBERSHIP_INVITATIONS_DATABASE_URL;
const enabled = process.env.MEMBERSHIP_INVITATIONS_ALLOW_DISPOSABLE_DB === "1";

test("membership invitations enforce tenant, email, expiry, replay, and delivery rules", {
  skip: !enabled || !databaseUrl
    ? "Set the explicit disposable membership-invitations PostgreSQL guards"
    : false,
  timeout: 120_000,
}, async () => {
  const target = new URL(databaseUrl!);
  assert.ok(["127.0.0.1", "localhost", "::1"].includes(target.hostname));
  assert.equal(target.pathname, "/membership_invitations_test");
  assert.equal(process.env.INTEGRATION_ALLOW_SCHEMA_RESET, "1");

  const { Client } = await import("pg");
  const client = new Client({ connectionString: databaseUrl });
  const certDirectory = await mkdtemp(join(tmpdir(), "inventra-invitations-cert-"));
  let smtp: import("smtp-server").SMTPServer | undefined;
  let dbClient: { $client: { end: () => Promise<void> } } | undefined;
  const ids = {
    companyA: randomUUID(),
    companyB: randomUUID(),
    admin: randomUUID(),
    viewer: randomUUID(),
    existingUser: randomUUID(),
  };
  const delivered: string[] = [];
  let rejectMail = false;
  const extractToken = (message: string) =>
    message.replace(/=\r?\n/g, "")
      .replace(/=([\da-f]{2})/gi, (_match, hex: string) => String.fromCharCode(parseInt(hex, 16)))
      .match(/token=([A-Za-z0-9_-]+)/)?.[1];

  try {
    const keyPath = join(certDirectory, "key.pem");
    const certPath = join(certDirectory, "cert.pem");
    execFileSync("openssl", [
      "req", "-x509", "-newkey", "rsa:2048", "-nodes", "-keyout", keyPath,
      "-out", certPath, "-days", "1", "-subj", "/CN=localhost",
      "-addext", "subjectAltName=DNS:localhost,IP:127.0.0.1",
    ]);
    const [key, certificate, { SMTPServer }] = await Promise.all([
      readFile(keyPath, "utf8"), readFile(certPath, "utf8"), import("smtp-server"),
    ]);
    smtp = new SMTPServer({
      key,
      cert: certificate,
      onAuth(auth, _session, callback) {
        callback(auth.username === "invite-test" && auth.password === "local-only"
          ? null : new Error("SMTP authentication rejected"), { user: auth.username });
      },
      onData(stream, _session, callback) {
        const chunks: Buffer[] = [];
        stream.on("data", (chunk: Buffer) => chunks.push(chunk));
        stream.on("end", () => {
          const message = Buffer.concat(chunks).toString("utf8");
          if (rejectMail) callback(new Error("delivery rejected"));
          else { delivered.push(message); callback(null, "accepted"); }
        });
      },
    });
    await new Promise<void>((resolve, reject) => {
      smtp!.once("error", reject);
      smtp!.listen(0, "127.0.0.1", resolve);
    });

    await client.connect();
    const tables = await client.query(
      "select table_name from information_schema.tables where table_schema='public' and table_type='BASE TABLE'"
    );
    assert.equal(tables.rowCount, 0, "Refusing to bootstrap a non-empty disposable database");
    const env: NodeJS.ProcessEnv = {
      ...process.env,
      NODE_ENV: "development",
      DATABASE_URL: databaseUrl!,
      APP_URL: "http://127.0.0.1:3000",
      JWT_SECRET: "membership-invitations-test-only-secret",
      COOKIE_SECURE: "false",
      NEXT_PUBLIC_API_URL: "http://127.0.0.1:3000",
      SMTP_HOST: "localhost",
      SMTP_PORT: String((smtp.server.address() as { port: number }).port),
      SMTP_USER: "invite-test",
      SMTP_PASS: "local-only",
      SMTP_FROM: "Invitations <no-reply@example.test>",
      SMTP_TLS_CA: certificate,
    };
    const schema = execFileSync("./node_modules/.bin/drizzle-kit", [
      "export", "--dialect", "postgresql", "--schema", "./src/server/db/schema.ts",
    ], { encoding: "utf8", env });
    await client.query(schema);
    Object.assign(process.env, env);

    const [{ InvitationsService }, { db }] = await Promise.all([
      import("../src/models/invitations/mvc/service"),
      import("../src/server/db"),
    ]);
    dbClient = db;
    await client.query(
      "insert into companies (id,name,country) values ($1,'Empresa A','PE'),($2,'Empresa B','PE')",
      [ids.companyA, ids.companyB]
    );
    await client.query(
      `insert into users (id,name,paternal_last_name,maternal_last_name,email,password)
       values ($1,'Admin','Uno','A','admin@example.test','hash'),
              ($2,'Viewer','Dos','B','viewer@example.test','hash'),
              ($3,'Existing','Tres','C','existing@example.test','original-password')`,
      [ids.admin, ids.viewer, ids.existingUser]
    );
    await client.query(
      "insert into memberships (company_id,user_id,role) values ($1,$2,'admin'),($1,$3,'viewer')",
      [ids.companyA, ids.admin, ids.viewer]
    );
    await client.query(
      "insert into memberships (company_id,user_id,role) values ($1,$2,'admin')",
      [ids.companyB, ids.existingUser]
    );

    const admin = { userId: ids.admin, email: "admin@example.test", name: "Admin", sessionVersion: 0, companyId: ids.companyA, role: UserRole.ADMIN };
    const invitee = { name: "New", paternalLastName: "Worker", maternalLastName: "One", password: "safe-test-password" };
    await assert.rejects(
      InvitationsService.create(ids.companyA, { userId: ids.viewer, sessionVersion: 0 }, { email: "denied@example.test", role: UserRole.CLERK }),
      /No tienes permiso/
    );
    await assert.rejects(
      InvitationsService.create(ids.companyB, admin, { email: "cross-tenant@example.test", role: UserRole.CLERK }),
      /membresía no vigente/
    );

    const created = await InvitationsService.create(ids.companyA, admin, { email: "new@example.test", role: UserRole.CLERK });
    assert.equal(created.email, "new@example.test");
    assert.equal(delivered.length, 1);
    const token = extractToken(delivered[0]!);
    assert.ok(token, "SMTP message contains the acceptance token");
    const [stored] = (await client.query(
      "select token_hash,expires_at,accepted_at,revoked_at from membership_invitations where email='new@example.test'"
    )).rows;
    assert.notEqual(stored.token_hash, token);
    assert.equal(stored.token_hash.length, 64);
    assert.ok(new Date(stored.expires_at).getTime() > Date.now() + 6 * 24 * 60 * 60 * 1000);
    await assert.rejects(
      client.query(
        "insert into membership_invitations (company_id,email,role,token_hash,expires_at) values ($1,'duplicate@example.test','super_admin',$2,now()+interval '1 day')",
        [ids.companyA, randomUUID()]
      ),
      (error: { code?: string }) => error.code === "23514"
    );
    await assert.rejects(
      client.query(
        "insert into membership_invitations (company_id,email,role,token_hash,expires_at) values ($1,'Mixed@Example.test','viewer',$2,now()+interval '1 day')",
        [ids.companyA, randomUUID()]
      ),
      (error: { code?: string }) => error.code === "23514"
    );
    await assert.rejects(
      client.query(
        "insert into membership_invitations (company_id,email,role,token_hash,expires_at) values ($1,'new@example.test','viewer',$2,now()+interval '1 day')",
        [ids.companyA, randomUUID()]
      ),
      (error: { code?: string }) => error.code === "23505"
    );

    const oldToken = token!;
    await InvitationsService.create(ids.companyA, admin, { email: "new@example.test", role: UserRole.CLERK });
    const newToken = extractToken(delivered[1]!);
    assert.ok(newToken && newToken !== oldToken);
    const [reissued] = (await client.query(
      "select token_hash from membership_invitations where email='new@example.test' and revoked_at is null"
    )).rows;
    assert.equal(reissued.token_hash, createHash("sha256").update(newToken!).digest("hex"));
    assert.equal(await InvitationsService.getByToken(oldToken), null, "reissue invalidates the previous token");

    await InvitationsService.accept(newToken!, null, invitee);
    const [newUser] = (await client.query(
      `select u.email,u.password,m.role from users u join memberships m on m.user_id=u.id
       where u.email='new@example.test' and m.company_id=$1`, [ids.companyA]
    )).rows;
    assert.equal(newUser.role, "clerk");
    assert.notEqual(newUser.password, invitee.password);
    await assert.rejects(InvitationsService.accept(newToken!, null, invitee), /no es válida o venció/);

    await InvitationsService.create(ids.companyA, admin, { email: "existing@example.test", role: UserRole.VIEWER });
    const existingToken = extractToken(delivered[2]!);
    assert.ok(existingToken);
    const existingSession = { userId: ids.existingUser, email: "existing@example.test", name: "Existing", sessionVersion: 0, companyId: ids.companyB, role: UserRole.ADMIN };
    await assert.rejects(InvitationsService.accept(existingToken!, admin, {}), /correo invitado/);
    await InvitationsService.accept(existingToken!, existingSession, {});
    const [preserved] = (await client.query("select password from users where id=$1", [ids.existingUser])).rows;
    assert.equal(preserved.password, "original-password");

    await InvitationsService.create(ids.companyA, admin, { email: "expired@example.test", role: UserRole.VIEWER });
    const expiredToken = extractToken(delivered[3]!);
    assert.ok(expiredToken);
    await client.query("update membership_invitations set expires_at=now()-interval '1 second' where email='expired@example.test'");
    await assert.rejects(InvitationsService.accept(expiredToken!, null, invitee), /no es válida o venció/);

    rejectMail = true;
    await assert.rejects(
      InvitationsService.create(ids.companyA, admin, { email: "mail-failure@example.test", role: UserRole.VIEWER }),
      /No se pudo enviar el correo/
    );
    const [failedDelivery] = (await client.query(
      "select revoked_at from membership_invitations where email='mail-failure@example.test'"
    )).rows;
    assert.ok(failedDelivery.revoked_at, "undelivered invitation is revoked");

    rejectMail = false;
    await InvitationsService.create(ids.companyA, admin, { email: "pending@example.test", role: UserRole.CLERK });
    await client.query(
      `insert into membership_invitations (company_id,email,role,token_hash,expires_at,created_at)
       select $1,'historical-' || n || '@example.test','viewer',gen_random_uuid()::text,
              now()-interval '1 day',now()-interval '2 days'
       from generate_series(1,7) n`, [ids.companyA]
    );
    const firstPage = await InvitationsService.getPage(ids.companyA, 1);
    const secondPage = await InvitationsService.getPage(ids.companyA, 2);
    const listed = firstPage.invitations;
    assert.equal(firstPage.hasNext, true);
    assert.equal(secondPage.hasNext, false);
    assert.equal(listed.length, 10);
    assert.equal(secondPage.invitations.length, 3);
    assert.equal(new Set([...listed, ...secondPage.invitations].map(({ id }) => id)).size, 13);
    assert.deepEqual(secondPage.invitations.map(({ id }) => id),
      (await InvitationsService.getPage(ids.companyA, 2)).invitations.map(({ id }) => id));
    assert.deepEqual(listed.filter(({ email }) => email === "new@example.test").map(({ status }) => status), ["accepted", "revoked"]);
    assert.equal(listed.find(({ email }) => email === "expired@example.test")?.status, "expired");
    assert.equal(listed.find(({ email }) => email === "mail-failure@example.test")?.status, "revoked");
    assert.equal(listed.find(({ email }) => email === "pending@example.test")?.status, "pending");
    assert.deepEqual(Object.keys(listed[0]!).sort(), ["email", "id", "role", "status", "statusDate"]);
    assert.deepEqual(await InvitationsService.getPage(ids.companyB, 1), { hasNext: false, invitations: [] });
  } finally {
    await dbClient?.$client.end();
    await client.end().catch(() => undefined);
    if (smtp?.server.listening) await new Promise<void>((resolve) => smtp!.close(() => resolve()));
    await rm(certDirectory, { recursive: true, force: true });
  }
});
