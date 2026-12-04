import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";

import { prepareTestSchema } from "./helpers/postgres-schema";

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
  const ownId = randomUUID();
  const otherId = randomUUID();
  const ownEmail = `own-${ownId}@example.invalid`;
  const otherEmail = `other-${otherId}@example.invalid`;
  let appDb: { $client: { end: () => Promise<void> } } | undefined;
  let fixturesCreated = false;
  try {
    await client.connect();
    await prepareTestSchema(client, databaseUrl!, ["users"]);
    await client.query(
      `insert into users (id,name,paternal_last_name,maternal_last_name,email,password)
       values ($1,'Ana','Uno','Dos',$3,'hash'),
              ($2,'Bea','Tres','Cuatro',$4,'hash')`,
      [ownId, otherId, ownEmail, otherEmail]
    );
    fixturesCreated = true;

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
    appDb = db;

    const updated = await AccountService.updateProfile(
      { userId: ownId, sessionVersion: 0 },
      { name: "Ana María", paternalLastName: "Pérez", maternalLastName: "Rojas" }
    );
    assert.deepEqual(updated, {
      name: "Ana María",
      paternalLastName: "Pérez",
      maternalLastName: "Rojas",
      email: ownEmail,
    });
    const [other] = (await client.query(
      "select name,paternal_last_name,maternal_last_name,email from users where id=$1",
      [otherId]
    )).rows;
    assert.deepEqual(other, {
      name: "Bea",
      paternal_last_name: "Tres",
      maternal_last_name: "Cuatro",
      email: otherEmail,
    });
    await assert.rejects(
      AccountService.updateProfile(
        { userId: ownId, sessionVersion: 1 },
        { name: "Changed", paternalLastName: "Pérez", maternalLastName: "Rojas" }
      ),
      /Sesión no vigente/
    );
  } finally {
    try {
      if (fixturesCreated) {
        await client.query("delete from users where id = any($1::uuid[])", [[ownId, otherId]]);
      }
    } finally {
      await Promise.all([client.end(), appDb?.$client.end()]);
    }
  }
});
