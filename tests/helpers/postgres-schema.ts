import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";

import type { Client } from "pg";

export async function prepareTestSchema(
  client: Client,
  databaseUrl: string,
  requiredTables: string[]
) {
  await client.query("BEGIN ISOLATION LEVEL READ COMMITTED");
  try {
    await client.query("select pg_advisory_xact_lock(hashtext($1))", ["inventra:integration-test-schema"]);
    const { rows } = await client.query<{ table_name: string }>(
      "select table_name from information_schema.tables where table_schema = 'public' and table_type = 'BASE TABLE'"
    );
    if (rows.length > 0) {
      const tables = new Set(rows.map(({ table_name }) => table_name));
      const missing = requiredTables.filter((table) => !tables.has(table));
      assert.equal(missing.length, 0, `Missing integration test tables: ${missing.join(", ")}`);
    } else {
      const schema = execFileSync(
        "./node_modules/.bin/drizzle-kit",
        ["export", "--dialect", "postgresql", "--schema", "./src/server/db/schema.ts"],
        { encoding: "utf8", env: { ...process.env, DATABASE_URL: databaseUrl } }
      );
      await client.query(schema);
    }
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  }
}
