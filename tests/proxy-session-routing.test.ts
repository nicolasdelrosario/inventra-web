import assert from "node:assert/strict";
import test from "node:test";

import { SignJWT } from "jose";
import { NextRequest } from "next/server";

test("login remains reachable when the browser carries a session token", async () => {
  Object.assign(process.env, {
    NODE_ENV: "test",
    DATABASE_URL: "postgres://localhost/unused",
    JWT_SECRET: "proxy-test-secret",
    NEXT_PUBLIC_API_URL: "http://localhost:3000",
  });
  const { proxy } = await import("../src/proxy");
  const token = await new SignJWT({
    userId: "stale-user",
    email: "stale@example.test",
    name: "Stale Session",
    sessionVersion: 0,
    companyId: "stale-company",
  })
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime("1h")
    .sign(new TextEncoder().encode("proxy-test-secret"));
  const request = new NextRequest("http://localhost/iniciar-sesion", {
    headers: { cookie: `session=${token}` },
  });
  const response = proxy(request);

  assert.equal(response.status, 200);
  assert.equal(response.headers.get("location"), null);
});
