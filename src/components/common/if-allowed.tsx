"use client";

import { ReactNode } from "react";

import { Permission } from "@/lib/rbac/permissions";
import { useRBACContext } from "@/models/auth/components/rbac-context";

type IfAllowedProps = {
  /** One permission required */
  permission?: Permission;

  /** Any of these permissions */
  anyOf?: Permission[];

  /** All of these permissions */
  allOf?: Permission[];

  /** Optional fallback content */
  fallback?: ReactNode;

  children: ReactNode;
};

/**
 * Hide or replace content based on the user's permissions.
 *
 * @example
 * // Render only if the user has the permission
 * <IfAllowed permission={Permission.CREATE_PRODUCT}>
 *   <CreateProductButton />
 * </IfAllowed>
 *
 * @example
 * // Require at least one of several permissions
 * <IfAllowed anyOf={[Permission.ADJUST_STOCK, Permission.TRANSFER_STOCK]}>
 *   <StockActionsMenu />
 * </IfAllowed>
 *
 * @example
 * // With fallback
 * <IfAllowed permission={Permission.EXPORT_REPORTS} fallback={<p>No access</p>}>
 *   <ExportButton />
 * </IfAllowed>
 */
export default function IfAllowed({
  permission,
  anyOf,
  allOf,
  fallback = null,
  children,
}: IfAllowedProps) {
  const { can, canAny, canAll } = useRBACContext();

  let allowed = true;

  if (permission) allowed = can(permission);
  else if (anyOf && anyOf.length > 0) allowed = canAny(anyOf);
  else if (allOf && allOf.length > 0) allowed = canAll(allOf);

  return allowed ? <>{children}</> : <>{fallback}</>;
}
