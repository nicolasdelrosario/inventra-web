import assert from "node:assert/strict";
import test from "node:test";

import { sessionSchema } from "../src/core/session";

const payload = {
  userId: "user-1",
  email: "user@example.com",
  name: "User",
  sessionVersion: 0,
};

test("session payload requires a nonnegative integer session version", () => {
  assert.equal(sessionSchema.safeParse(payload).success, true);
  assert.equal(sessionSchema.safeParse({ ...payload, sessionVersion: -1 }).success, false);
  assert.equal(sessionSchema.safeParse({ ...payload, sessionVersion: 1.2 }).success, false);
  const legacyPayload = { ...payload };
  delete (legacyPayload as Partial<typeof payload>).sessionVersion;
  assert.equal(sessionSchema.safeParse(legacyPayload).success, false);
});
