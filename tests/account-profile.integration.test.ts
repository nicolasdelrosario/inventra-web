import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";

const databaseUrl = process.env.TEST_ACCOUNT_PROFILE_DATABASE_URL;

test("profile updates only the authenticated user's personal names", {
  skip: !databaseUrl ? "Set TEST_ACCOUNT_PROFILE_DATABASE_URL to isolated loopback PostgreSQL" : false,
}, async () => {
  const url = new URL(databaseUrl!);
  assert.ok(["127.0.0.1", "localhost", "::1"].includes(url.hostname));
  assert.equal(url.pathname, "/account_profile_test");
  assert.equal(process.env.INTEGRATION_ALLOW_SCHEMA_RESET, "1");

  const { Client } = await import("pg");
  const client = new Client({ connectionString: databaseUrl });
  await client.connect();
  const ownId = randomUUID();
  const otherId = randomUUID();
  try {
    await client.query(
      `insert into users (id,name,paternal_last_name,maternal_last_name,email,password)
       values ($1,'Ana','Uno','Dos','own@example.invalid','hash'),
              ($2,'Bea','Tres','Cuatro','other@example.invalid','hash')`,
      [ownId, otherId]
    );

    Object.assign(process.env, {
      NODE_ENV: "test",
      DATABASE_URL: databaseUrl,
      JWT_SECRET: "isolated-account-profile-test-secret",
      COOKIE_SECURE: "false",
      NEXT_PUBLIC_API_URL: "http://localhost:3000",
    });
    const [{ AccountService }, { db }] = await Promise.all([
      import("../src/models/account/mvc/service"),
      import("../src/server/db"),
    ]);

    const updated = await AccountService.updateProfile(
      { userId: ownId, sessionVersion: 0 },
      { name: "Ana María", paternalLastName: "Pérez", maternalLastName: "Rojas" }
    );
    assert.deepEqual(updated, {
      name: "Ana María",
      paternalLastName: "Pérez",
      maternalLastName: "Rojas",
      email: "own@example.invalid",
    });
    const [other] = (await client.query(
      "select name,paternal_last_name,maternal_last_name,email from users where id=$1",
      [otherId]
    )).rows;
    assert.deepEqual(other, {
      name: "Bea",
      paternal_last_name: "Tres",
      maternal_last_name: "Cuatro",
      email: "other@example.invalid",
    });
    await assert.rejects(
      AccountService.updateProfile(
        { userId: ownId, sessionVersion: 1 },
        { name: "Changed", paternalLastName: "Pérez", maternalLastName: "Rojas" }
      ),
      /Sesión no vigente/
    );
    await db.$client.end();
  } finally {
    await client.query("delete from users where id = any($1::uuid[])", [[ownId, otherId]]);
    await client.end();
  }
});
