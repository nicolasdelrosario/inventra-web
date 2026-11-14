import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("Vercel schedules demo cleanup every 15 minutes via POST", async () => {
  const config = JSON.parse(await readFile("vercel.json", "utf8")) as {
    schedules: Record<
      string,
      { schedule: string; path: string; requestMethod: string }
    >;
  };

  assert.deepEqual(config.schedules["demo-cleanup"], {
    schedule: "*/15 * * * *",
    path: "/api/cron/demo-cleanup",
    requestMethod: "POST",
  });
});
