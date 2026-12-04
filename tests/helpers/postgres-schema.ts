import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";

import type { Client } from "pg";

export async function prepareTestSchema(
  client: Client,
  databaseUrl: string,
  requiredTables: string[]
) {
  const { rows } = await client.query<{ table_name: string }>(
    "select table_name from information_schema.tables where table_schema = 'public' and table_type = 'BASE TABLE'"
  );
  if (rows.length > 0) {
    const tables = new Set(rows.map(({ table_name }) => table_name));
    assert.ok(
      requiredTables.every((table) => tables.has(table)),
      "Existing tables do not match the integration test schema"
    );
    return;
  }

  const schema = execFileSync(
    "./node_modules/.bin/drizzle-kit",
    ["export", "--dialect", "postgresql", "--schema", "./src/server/db/schema.ts"],
    { encoding: "utf8", env: { ...process.env, DATABASE_URL: databaseUrl } }
  );
  await client.query(schema);
}
