import assert from "node:assert/strict";
import test from "node:test";

import { UserRole } from "@/core/constants";
import {
  canGrantRole,
  preservesActiveAdministrator,
} from "@/lib/rbac/membership-policy";
import { ROLE_PERMISSIONS } from "@/lib/rbac/roles";
import { updateMemberSchema } from "@/models/memberships/schemas";

test("membership patch accepts only non-empty role/status changes", () => {
  assert.equal(
    updateMemberSchema.safeParse({ role: UserRole.MANAGER }).success,
    true
  );
  assert.equal(updateMemberSchema.safeParse({ isActive: false }).success, true);
  assert.equal(updateMemberSchema.safeParse({}).success, false);
  for (const key of [
    "name",
    "email",
    "password",
    "isActive",
    "sessionVersion",
  ]) {
    assert.equal(
      updateMemberSchema.safeParse({ role: UserRole.ADMIN, [key]: "x" })
        .success,
      false
    );
  }
});

test("role grants are permission inclusion, not an invented role ranking", () => {
  for (const actor of Object.values(UserRole))
    for (const requested of Object.values(UserRole)) {
      assert.equal(
        canGrantRole(actor, requested),
        ROLE_PERMISSIONS[requested].every((permission) =>
          ROLE_PERMISSIONS[actor].includes(permission)
        )
      );
    }
  assert.equal(canGrantRole(UserRole.VIEWER, UserRole.ADMIN), false);
  assert.equal(canGrantRole(UserRole.ADMIN, UserRole.SUPER_ADMIN), true);
});

test("demotion or deactivation cannot remove the last active administrator", () => {
  assert.equal(preservesActiveAdministrator(1, true, false), false);
  assert.equal(preservesActiveAdministrator(2, true, false), true);
  assert.equal(preservesActiveAdministrator(1, true, true), true);
  assert.equal(preservesActiveAdministrator(1, false, false), true);
});
