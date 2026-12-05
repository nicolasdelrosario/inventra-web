import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import { NextRequest } from "next/server";

import { recoveryBaseUrl } from "../src/models/auth/recovery-url";

test("recovery routes exist, are noindex, and reset does not expose token in page code", async () => {
  const [forgot, reset, form, email, submit] = await Promise.all([
    readFile("src/app/(auth)/olvide-contrasena/page.tsx", "utf8"),
    readFile("src/app/(auth)/restablecer-contrasena/page.tsx", "utf8"),
    readFile("src/models/auth/components/recovery-forms.tsx", "utf8"),
    readFile("src/models/auth/recovery-email.ts", "utf8"),
    readFile("src/app/(auth)/restablecer-contrasena/submit/route.ts", "utf8"),
  ]);
  assert.match(forgot, /robots: \{ index: false, follow: false \}/);
  assert.match(reset, /robots: \{ index: false, follow: false \}/);
  assert.match(email, /restablecer-contrasena/);
  assert.match(form, /\/restablecer-contrasena\/submit/);
  assert.doesNotMatch(
    reset + form,
    /x-internal-reset-token|initialToken|resetToken/
  );
  assert.match(submit, /request\.cookies\.get\(TOKEN_COOKIE\)/);
  assert.match(submit, /request\.headers\.get\("origin"\)/);
  assert.doesNotMatch(submit, /x-internal-reset-token/);
  assert.match(form, /El enlace no es válido o ha caducado/);
  assert.doesNotMatch(form, /console\.(?:log|error).*token/i);
});

test("recovery token is stripped before rendering and recovery paths bypass cookie redirects", async () => {
  const environment = process.env as Record<string, string | undefined>;
  environment.NODE_ENV ??= "test";
  environment.DATABASE_URL ??= "postgres://localhost/test";
  environment.JWT_SECRET ??= "test-secret-not-used-for-any-network-access";
  environment.NEXT_PUBLIC_API_URL ??= "http://localhost:3000";
  environment.APP_URL ??= "https://inventra.example";
  const { proxy } = await import("../src/proxy");
  const redirect = proxy(
    new NextRequest(
      "https://inventra.example/restablecer-contrasena?token=secret",
      {
        headers: { cookie: "session=malformed" },
      }
    )
  );
  assert.equal(redirect.status, 307);
  assert.equal(
    redirect.headers.get("location"),
    "https://inventra.example/restablecer-contrasena?recovery=1"
  );
  assert.match(
    redirect.headers.get("set-cookie") ?? "",
    /recovery_reset_token=secret/
  );
  assert.match(redirect.headers.get("set-cookie") ?? "", /HttpOnly/);
  assert.match(redirect.headers.get("set-cookie") ?? "", /SameSite=lax/);
  assert.match(redirect.headers.get("set-cookie") ?? "", /Secure/);
  assert.match(
    redirect.headers.get("set-cookie") ?? "",
    /Path=\/restablecer-contrasena/
  );
  assert.equal(redirect.headers.get("referrer-policy"), "no-referrer");
  assert.equal(redirect.headers.get("cache-control"), "no-store");
  const pageResponse = proxy(
    new NextRequest(
      "https://inventra.example/restablecer-contrasena?recovery=1",
      {
        headers: {
          cookie: "session=malformed; recovery_reset_token=known-reset-token",
        },
      }
    )
  );
  assert.equal(
    pageResponse.headers.get("x-middleware-request-x-internal-reset-token"),
    null
  );
  assert.doesNotMatch(
    pageResponse.headers.get("set-cookie") ?? "",
    /recovery_reset_token=;/
  );
  const missingToken = proxy(
    new NextRequest("https://inventra.example/restablecer-contrasena", {
      headers: { cookie: "recovery_reset_token=stale-token" },
    })
  );
  assert.equal(
    missingToken.headers.get("location"),
    "https://inventra.example/restablecer-contrasena"
  );
  assert.match(
    missingToken.headers.get("set-cookie") ?? "",
    /recovery_reset_token=;/
  );
  const emptyToken = proxy(
    new NextRequest("https://inventra.example/restablecer-contrasena?token=", {
      headers: { cookie: "recovery_reset_token=stale-token" },
    })
  );
  assert.equal(
    emptyToken.headers.get("location"),
    "https://inventra.example/restablecer-contrasena"
  );
  assert.match(
    emptyToken.headers.get("set-cookie") ?? "",
    /recovery_reset_token=;/
  );
  for (const path of ["/olvide-contrasena", "/restablecer-contrasena"]) {
    const request = new NextRequest(`https://inventra.example${path}`, {
      headers: { cookie: "session=malformed" },
    });
    const response = proxy(request);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("location"), null);
    if (path === "/restablecer-contrasena") {
      assert.equal(response.headers.get("referrer-policy"), "no-referrer");
      assert.equal(response.headers.get("cache-control"), "no-store");
      assert.equal(response.headers.get("x-robots-tag"), "noindex, nofollow");
    } else {
      assert.equal(response.headers.get("referrer-policy"), null);
    }
  }
  const otherPublic = proxy(
    new NextRequest("https://inventra.example/iniciar-sesion", {
      headers: { cookie: "session=malformed" },
    })
  );
  assert.equal(otherPublic.status, 200);
  assert.equal(otherPublic.headers.get("location"), null);
});

test("recovery base URL enforces HTTPS except explicit non-production loopback", () => {
  assert.equal(
    recoveryBaseUrl("https://app.example/path", "production").origin,
    "https://app.example"
  );
  assert.equal(
    recoveryBaseUrl("http://127.0.0.1:3000", "test").origin,
    "http://127.0.0.1:3000"
  );
  for (const value of [
    "http://app.example",
    "http://127.0.0.1",
    "https://user:pass@app.example",
    "https://app.example?token=x",
    "https://app.example/#fragment",
  ])
    assert.throws(() => recoveryBaseUrl(value, "production"));
  assert.throws(() => recoveryBaseUrl("http://[::1]", "production"));
});

test("server reset endpoint rejects cross-origin requests and preserves the cookie for password retry", async () => {
  const environment = process.env as Record<string, string | undefined>;
  environment.NODE_ENV ??= "test";
  environment.DATABASE_URL ??= "postgres://localhost/test";
  environment.JWT_SECRET ??= "test-secret-not-used-for-network-access";
  environment.NEXT_PUBLIC_API_URL ??= "http://localhost:3000";
  environment.APP_URL ??= "https://inventra.example";
  const { POST } =
    await import("../src/app/(auth)/restablecer-contrasena/submit/route");
  const crossSite = await POST(
    new NextRequest("https://inventra.example/restablecer-contrasena/submit", {
      method: "POST",
      headers: {
        origin: "https://attacker.example",
        cookie: "recovery_reset_token=opaque-test-token",
        "content-type": "application/json",
      },
      body: JSON.stringify({ password: "valid-password" }),
    })
  );
  assert.equal(crossSite.status, 403);
  assert.equal(crossSite.headers.get("set-cookie"), null);
  assert.doesNotMatch(await crossSite.text(), /opaque-test-token/);

  const missingOrigin = await POST(
    new NextRequest("https://inventra.example/restablecer-contrasena/submit", {
      method: "POST",
      headers: {
        cookie: "recovery_reset_token=opaque-test-token",
        "content-type": "application/json",
      },
      body: JSON.stringify({ password: "valid-password" }),
    })
  );
  assert.equal(missingOrigin.status, 403);
  assert.equal(missingOrigin.headers.get("set-cookie"), null);

  const conflictingFetchSite = await POST(
    new NextRequest("https://inventra.example/restablecer-contrasena/submit", {
      method: "POST",
      headers: {
        origin: "https://inventra.example",
        "sec-fetch-site": "cross-site",
        cookie: "recovery_reset_token=opaque-test-token",
        "content-type": "application/json",
      },
      body: JSON.stringify({ password: "valid-password" }),
    })
  );
  assert.equal(conflictingFetchSite.status, 403);
  assert.equal(conflictingFetchSite.headers.get("set-cookie"), null);

  const invalidPassword = await POST(
    new NextRequest("https://inventra.example/restablecer-contrasena/submit", {
      method: "POST",
      headers: {
        origin: "https://inventra.example",
        "sec-fetch-site": "same-origin",
        cookie: "recovery_reset_token=opaque-test-token",
        "content-type": "application/json",
      },
      body: JSON.stringify({ password: "short" }),
    })
  );
  assert.equal(invalidPassword.status, 422);
  assert.equal(invalidPassword.headers.get("set-cookie"), null);
  assert.doesNotMatch(await invalidPassword.text(), /opaque-test-token/);

  const { resetPasswordSchema } = await import("../src/models/auth/schemas");
  for (const password of ["      ", "  abc  "]) {
    assert.equal(resetPasswordSchema.safeParse({ token: "fixture", password }).success, false);
  }
  assert.equal(resetPasswordSchema.parse({ token: "fixture", password: "  valid-password  " }).password, "valid-password");
});
