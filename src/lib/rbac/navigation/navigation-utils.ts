import { UserRole } from "@/core/constants";
import { hasPermission } from "@/lib/rbac/roles";

import { NAVIGATION_CONFIG, NavigationItem } from "./navigation-config";

export function filterNavigationByRole(
  items: NavigationItem[],
  role: UserRole
): NavigationItem[] {
  return items
    .map((item): NavigationItem | null => {
      // If the item requires a permission and the role doesn't have it, hide it
      if (item.permission && !hasPermission(role, item.permission)) {
        return null;
      }

      // If the item has children, filter them recursively
      if (item.children && item.children.length > 0) {
        const visibleChildren = filterNavigationByRole(item.children, role);

        // If no visible children, hide the group
        if (visibleChildren.length === 0) {
          return null;
        }

        return { ...item, children: visibleChildren };
      }

      return item;
    })
    .filter((item): item is NavigationItem => item !== null);
}

/** Return the filtered navigation for rendering */
export function getNavigationForRole(role: UserRole): NavigationItem[] {
  return filterNavigationByRole(NAVIGATION_CONFIG, role);
}

/** Check if a user can access a specific route */
export function canAccessRoute(role: UserRole, href: string): boolean {
  const findItem = (items: NavigationItem[]): NavigationItem | null => {
    for (const item of items) {
      if (item.href === href) return item;
      if (item.children) {
        const found = findItem(item.children);
        if (found) return found;
      }
    }
    return null;
  };

  const item = findItem(NAVIGATION_CONFIG);

  if (!item) return true;

  if (!item.permission) return true;

  return hasPermission(role, item.permission);
}

/** Find an item in the navigation tree by its href */
export function findItemByHref(
  items: NavigationItem[],
  href: string
): NavigationItem | null {
  for (const item of items) {
    if (item.href === href) return item;
    if (item.children) {
      const found = findItemByHref(item.children, href);
      if (found) return found;
    }
  }
  return null;
}

/** Get the breadcrumb trail for a given pathname */
export function getBreadcrumbs(
  items: NavigationItem[],
  pathname: string
): NavigationItem[] {
  const segments = pathname.split("/").filter(Boolean);
  const breadcrumbs: NavigationItem[] = [];
  let currentPath = "";

  for (const segment of segments) {
    currentPath += `/${segment}`;

    const item = findItemByHref(items, currentPath);
    if (item) {
      breadcrumbs.push(item);
    }
  }

  return breadcrumbs;
}
