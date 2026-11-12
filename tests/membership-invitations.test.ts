import assert from "node:assert/strict";
import test from "node:test";

import { UserRole } from "../src/core/constants";
import {
  acceptInvitationSchema,
  createInvitationSchema,
  newInviteeSchema,
} from "../src/models/invitations/schemas";

test("invitation creation normalizes email and only accepts predefined non-super-admin roles", () => {
  assert.deepEqual(
    createInvitationSchema.parse({ email: " Worker@Example.com ", role: UserRole.CLERK }),
    { email: "worker@example.com", role: UserRole.CLERK }
  );
  assert.equal(createInvitationSchema.safeParse({ email: "x@example.com", role: UserRole.SUPER_ADMIN }).success, false);
  assert.equal(createInvitationSchema.safeParse({ email: "worker@example.com", role: UserRole.VIEWER, companyId: "other" }).success, false);
});

test("new account details are complete and bounded; existing account acceptance carries no account fields", () => {
  assert.equal(newInviteeSchema.safeParse({ name: "Ana", paternalLastName: "Pérez", maternalLastName: "Rojas", password: "12345678" }).success, true);
  assert.equal(newInviteeSchema.safeParse({ name: "Ana", paternalLastName: "Pérez", maternalLastName: "Rojas", password: "short" }).success, false);
  assert.deepEqual(acceptInvitationSchema.parse({}), {});
  assert.equal(acceptInvitationSchema.safeParse({ name: "Ana" }).success, false);
  assert.equal(acceptInvitationSchema.safeParse({ role: UserRole.ADMIN }).success, false);
});
