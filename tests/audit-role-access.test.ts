import assert from "node:assert/strict";
import test from "node:test";

import { UserRole } from "../src/core/constants";
import { Routes } from "../src/core/routes";
import {
  canAccessRoute,
  getNavigationForRole,
} from "../src/lib/rbac/navigation/navigation-utils";
import { Permission } from "../src/lib/rbac/permissions";
import { hasPermission } from "../src/lib/rbac/roles";

test("audit access is restricted to administrators", () => {
  assert.equal(hasPermission(UserRole.ADMIN, Permission.READ_AUDIT), true);
  assert.equal(hasPermission(UserRole.SUPER_ADMIN, Permission.READ_AUDIT), true);
  assert.equal(hasPermission(UserRole.MANAGER, Permission.READ_AUDIT), false);
  assert.equal(hasPermission(UserRole.CLERK, Permission.READ_AUDIT), false);
  assert.equal(hasPermission(UserRole.VIEWER, Permission.READ_AUDIT), false);
  assert.equal(canAccessRoute(UserRole.MANAGER, Routes.audit.path), false);
  assert.ok(getNavigationForRole(UserRole.ADMIN).some(({ href }) => href === Routes.audit.path));
  assert.ok(!getNavigationForRole(UserRole.MANAGER).some(({ href }) => href === Routes.audit.path));
  assert.ok(!getNavigationForRole(UserRole.ADMIN).some(({ href }) => href === Routes.inventorySettings.path));
});
