import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import test from "node:test";

test("Drizzle exports the Kardex bigint columns with zero defaults", () => {
  const ddl = execFileSync(
    "./node_modules/.bin/drizzle-kit",
    [
      "export",
      "--dialect",
      "postgresql",
      "--schema",
      "./src/server/db/schema.ts",
    ],
    { encoding: "utf8" }
  );
  const kardex = ddl.match(/CREATE TABLE "kardex" \([\s\S]+?\n\);/)?.[0];
  assert.ok(kardex, "Drizzle returned no DDL for Kardex");
  assert.match(kardex, /"total_cost_cents" bigint DEFAULT 0 NOT NULL/);
  assert.match(kardex, /"balance_value_cents" bigint DEFAULT 0 NOT NULL/);
});
