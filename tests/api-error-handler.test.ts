import assert from "node:assert/strict";
import test from "node:test";

import { Elysia, t } from "elysia";

import { errorHandler } from "../src/app/api/[[...slugs]]/error-handler";
import { RateLimitError, ServiceError } from "../src/core/errors";

test("logs only safe metadata for internal API failures", async (context) => {
  const log = context.mock.method(console, "error", () => undefined);
  const app = new Elysia()
    .onError(errorHandler)
    .post("/account", () => "ok", { body: t.Object({ attempts: t.Number() }) })
    .get("/business", () => {
      throw new ServiceError("Operación no disponible");
    })
    .get("/limited", () => {
      throw new RateLimitError(45);
    })
    .get("/account/:id", () => {
      throw new Error("synthetic-internal-secret");
    });

  const invalid = await app.handle(
    new Request("http://localhost/account", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ attempts: "synthetic-invalid-value" }),
    })
  );
  assert.equal(invalid.status, 422);
  assert.equal(
    (await invalid.json()).message,
    "Ha ocurrido un error de validación"
  );
  const business = await app.handle(new Request("http://localhost/business"));
  assert.equal(business.status, 400);
  assert.deepEqual(await business.json(), {
    message: "Operación no disponible",
  });
  const limited = await app.handle(new Request("http://localhost/limited"));
  assert.equal(limited.status, 429);
  assert.equal(limited.headers.get("retry-after"), "45");
  assert.equal(log.mock.callCount(), 0);

  const failed = await app.handle(
    new Request("http://localhost/account/synthetic-id?value=synthetic-query")
  );
  assert.equal(failed.status, 500);
  assert.deepEqual(await failed.json(), {
    message: "Ha ocurrido un error interno del servidor",
  });
  assert.deepEqual(
    log.mock.calls.map((call) => call.arguments),
    [
      [
        "api_request_failed",
        { code: "UNKNOWN", method: "GET", route: "/account/:id" },
      ],
    ]
  );
});
