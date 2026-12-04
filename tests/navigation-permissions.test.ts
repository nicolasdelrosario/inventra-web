import assert from "node:assert/strict";
import test from "node:test";

import { UserRole } from "../src/core/constants";
import { Routes } from "../src/core/routes";
import { NAVIGATION_CONFIG } from "../src/lib/rbac/navigation/navigation-config";
import {
  canAccessRoute,
  getBreadcrumbs,
  getNavigationForRole,
} from "../src/lib/rbac/navigation/navigation-utils";

test("settings navigation follows each destination's read permission", () => {
  const settingsFor = (role: UserRole) =>
    getNavigationForRole(role)
      .find((item) => item.id === "settings")
      ?.children?.map((item) => item.href);

  assert.deepEqual(settingsFor(UserRole.CLERK), [Routes.notifications.path]);
  assert.deepEqual(settingsFor(UserRole.VIEWER), [
    Routes.companySettings.path,
    Routes.notifications.path,
  ]);
  assert.deepEqual(settingsFor(UserRole.MANAGER), [
    Routes.companySettings.path,
    Routes.users.path,
    Routes.notifications.path,
  ]);
});

test("shared group URLs use the destination's permission and breadcrumb label", () => {
  assert.equal(canAccessRoute(UserRole.VIEWER, Routes.users.path), false);
  assert.equal(canAccessRoute(UserRole.MANAGER, Routes.users.path), true);
  assert.equal(
    getBreadcrumbs(NAVIGATION_CONFIG, Routes.users.path).at(-1)?.label,
    "Usuarios"
  );
});
