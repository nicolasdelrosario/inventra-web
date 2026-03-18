"use client";

import { ReactNode } from "react";

import { ActionPermission, ActionContext } from "@/lib/rbac/action-permissions";
import { useRBACContext } from "@/models/auth/components/rbac-context";

import { Button } from "@/components/ui/button";

type ButtonProps = React.ComponentProps<typeof Button>;

type ActionGuardProps = {
  action: ActionPermission;
  context?: Partial<ActionContext>;
  fallback?: ReactNode;
  children: ReactNode;
};

/**
 * Show `children` only if the user can execute `action`.
 * With the given context (e.g., who created the resource, order status).
 *
 * @example
 * // Only the creator or Admin can edit a draft order
 * <ActionGuard
 *   action={ActionPermission.EDIT_ORDER}
 *   context={{ resourceCreatedById: order.createdById, orderStatus: order.status }}
 * >
 *   <EditOrderButton />
 * </ActionGuard>
 */
export function ActionGuard({
  action,
  context,
  fallback = null,
  children,
}: ActionGuardProps) {
  const { canDo } = useRBACContext();

  return canDo(action, context) ? <>{children}</> : <>{fallback}</>;
}

type ActionButtonProps = ButtonProps & {
  action: ActionPermission;
  context?: Partial<ActionContext>;
  children: ReactNode;
};

/**
 * Button that only renders if the user can execute `action`.
 *
 * @example
 * // Only Manager+ sees the approve button
 * <ActionButton
 *   action={ActionPermission.APPROVE_ORDER}
 *   context={{ orderStatus: order.status }}
 *   onClick={() => approveOrder(order.id)}
 *   variant="default"
 * >
 *   Approve order
 * </ActionButton>
 */
export function ActionButton({
  action,
  context,
  children,
  ...props
}: ActionButtonProps) {
  const { canDo } = useRBACContext();

  if (!canDo(action, context)) return null;

  return <Button {...props}>{children}</Button>;
}
