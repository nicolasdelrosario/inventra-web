import assert from "node:assert/strict";
import test from "node:test";

const baseUrl = process.env.RECOVERY_HANDOFF_TEST_URL;

test(
  "recovery HTTP handoff keeps the token HttpOnly through refresh and clears malformed links",
  {
    skip: !baseUrl
      ? "Set RECOVERY_HANDOFF_TEST_URL to an isolated local Next server"
      : false,
    timeout: 30_000,
  },
  async () => {
    const origin = new URL(baseUrl!);
    assert.ok(["localhost", "127.0.0.1", "::1"].includes(origin.hostname));
    const resetUrl = new URL("/restablecer-contrasena", origin);
    const linkResponse = await fetch(`${resetUrl}?token=http-test-only-token`, {
      redirect: "manual",
    });
    assert.equal(linkResponse.status, 307);
    assert.equal(
      linkResponse.headers.get("location"),
      "/restablecer-contrasena?recovery=1"
    );
    const setCookies = linkResponse.headers.getSetCookie();
    const resetCookie = setCookies.find((cookie) =>
      cookie.startsWith("recovery_reset_token=")
    );
    assert.ok(resetCookie);
    assert.match(resetCookie, /HttpOnly/);
    assert.match(resetCookie, /SameSite=lax/i);
    assert.match(resetCookie, /Path=\/restablecer-contrasena/);
    if (origin.protocol === "https:") assert.match(resetCookie, /Secure/);
    const cookiePair = resetCookie.split(";", 1)[0]!;

    const cleanLandingUrl = new URL(
      linkResponse.headers.get("location")!,
      origin
    );
    const page = await fetch(cleanLandingUrl, {
      headers: { cookie: cookiePair },
    });
    assert.equal(page.status, 200);
    assert.equal(page.headers.get("referrer-policy"), "no-referrer");
    assert.match(
      page.headers.get("cache-control") ?? "",
      /(?:^|,)\s*no-store(?:,|$)/
    );
    assert.doesNotMatch(await page.text(), /http-test-only-token/);

    const retry = await fetch(
      new URL("/restablecer-contrasena/submit", origin),
      {
        method: "POST",
        headers: {
          origin: origin.origin,
          "sec-fetch-site": "same-origin",
          "content-type": "application/json",
          cookie: cookiePair,
        },
        body: JSON.stringify({ password: "short" }),
      }
    );
    assert.equal(retry.status, 422);
    assert.equal(
      retry.headers.get("set-cookie"),
      null,
      "password validation keeps the reset cookie for retry"
    );

    const refresh = await fetch(cleanLandingUrl, {
      headers: { cookie: cookiePair },
    });
    assert.equal(refresh.status, 200);
    assert.doesNotMatch(await refresh.text(), /http-test-only-token/);

    const missingLink = await fetch(
      new URL("/restablecer-contrasena", origin),
      {
        headers: { cookie: cookiePair },
        redirect: "manual",
      }
    );
    assert.equal(missingLink.status, 307);
    assert.ok(
      missingLink.headers
        .getSetCookie()
        .some(
          (cookie) =>
            cookie.startsWith("recovery_reset_token=") &&
            /Max-Age=0/.test(cookie)
        )
    );

    const emptyLink = await fetch(`${resetUrl}?token=`, {
      headers: { cookie: cookiePair },
      redirect: "manual",
    });
    assert.equal(emptyLink.status, 307);
    assert.ok(
      emptyLink.headers
        .getSetCookie()
        .some(
          (cookie) =>
            cookie.startsWith("recovery_reset_token=") &&
            /Max-Age=0/.test(cookie)
        )
    );
  }
);
