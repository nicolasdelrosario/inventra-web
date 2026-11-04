import assert from "node:assert/strict";
import test from "node:test";

import { NextRequest } from "next/server";

test("login remains reachable when the browser carries a stale session cookie", async () => {
  Object.assign(process.env, {
    NODE_ENV: "test",
    DATABASE_URL: "postgres://localhost/unused",
    JWT_SECRET: "proxy-test-secret",
    NEXT_PUBLIC_API_URL: "http://localhost:3000",
  });
  const { proxy } = await import("../src/proxy");
  const request = new NextRequest("http://localhost/iniciar-sesion", {
    headers: { cookie: "session=stale-or-revoked-token" },
  });
  const response = proxy(request);

  assert.equal(response.status, 200);
  assert.equal(response.headers.get("location"), null);
});
