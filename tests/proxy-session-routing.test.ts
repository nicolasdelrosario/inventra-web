import assert from "node:assert/strict";
import test from "node:test";

import { SignJWT } from "jose";
import { NextRequest } from "next/server";

test("login and demo reach the server when the browser carries an unresolved token", async () => {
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
  for (const path of ["/iniciar-sesion", "/demo"]) {
    const response = proxy(new NextRequest(`http://localhost${path}`, {
      headers: { cookie: `session=${token}` },
    }));
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("location"), null);
  }
});

test("legal pages remain public for visitors and authenticated users", async () => {
  const { proxy } = await import("../src/proxy");
  const token = await new SignJWT({
    userId: "legal-user",
    email: "legal@example.test",
    name: "Legal User",
    sessionVersion: 0,
    companyId: "legal-company",
  })
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime("1h")
    .sign(new TextEncoder().encode("proxy-test-secret"));

  for (const path of ["/terminos", "/privacidad"]) {
    const requestHeaders: HeadersInit[] = [{}, { cookie: `session=${token}` }];
    for (const headers of requestHeaders) {
      const response = proxy(
        new NextRequest(`http://localhost${path}`, { headers })
      );

      assert.equal(response.status, 200, `${path} should remain reachable`);
      assert.equal(response.headers.get("location"), null);
    }
  }
});

test("users without a company can still reach workspace onboarding", async () => {
  const { proxy } = await import("../src/proxy");
  const token = await new SignJWT({
    userId: "onboarding-user",
    email: "onboarding@example.test",
    name: "Onboarding User",
    sessionVersion: 0,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime("1h")
    .sign(new TextEncoder().encode("proxy-test-secret"));

  for (const path of ["/seleccionar-empresa", "/crear-empresa"]) {
    const response = proxy(
      new NextRequest(`http://localhost${path}`, {
        headers: { cookie: `session=${token}` },
      })
    );

    assert.equal(response.status, 200, `${path} should remain reachable`);
    assert.equal(response.headers.get("location"), null);
  }

  const dashboard = proxy(
    new NextRequest("http://localhost/dashboard", {
      headers: { cookie: `session=${token}` },
    })
  );
  assert.equal(
    dashboard.headers.get("location"),
    "http://localhost/seleccionar-empresa"
  );
});

test("a workspace session can reopen the company selector", async () => {
  const { proxy } = await import("../src/proxy");
  const token = await new SignJWT({ companyId: "active-company" })
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime("1h")
    .sign(new TextEncoder().encode("proxy-test-secret"));
  const headers = { cookie: `session=${token}` };
  const selector = proxy(
    new NextRequest("http://localhost/seleccionar-empresa", { headers })
  );
  assert.equal(selector.status, 200);
  assert.equal(selector.headers.get("location"), null);

  const creation = proxy(
    new NextRequest("http://localhost/crear-empresa", { headers })
  );
  assert.equal(creation.headers.get("location"), "http://localhost/dashboard");
});

test("invitation acceptance remains reachable for authenticated sessions", async () => {
  const { proxy } = await import("../src/proxy");
  const token = await new SignJWT({
    userId: "invited-user",
    email: "invitee@example.test",
    name: "Invited User",
    sessionVersion: 0,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime("1h")
    .sign(new TextEncoder().encode("proxy-test-secret"));
  const response = proxy(
    new NextRequest("http://localhost/aceptar-invitacion?token=single-use-token", {
      headers: { cookie: `session=${token}` },
    })
  );

  assert.equal(response.status, 200);
  assert.equal(response.headers.get("location"), null);
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.equal(response.headers.get("referrer-policy"), "no-referrer");
  assert.equal(response.headers.get("x-robots-tag"), "noindex, nofollow");
});

test("los metadatos públicos quedan fuera del proxy y el panel sigue protegido", async () => {
  const { config } = await import("../src/proxy");
  const matches = (pathname: string) =>
    new RegExp(`^${config.matcher[0]}$`).test(pathname);

  for (const path of ["/robots.txt", "/sitemap.xml", "/manifest.webmanifest"])
    assert.equal(matches(path), false, `${path} debe servirse sin sesión`);
  for (const path of ["/", "/dashboard", "/dashboard/reportes", "/robots.txt/otra"])
    assert.equal(matches(path), true, `${path} debe pasar por el proxy`);
});
