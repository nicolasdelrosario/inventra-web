"use client";

import { createContext, useContext } from "react";
import { Permission } from "@/lib/rbac/permissions";
import { ActionPermission, ActionContext } from "@/lib/rbac/action-permissions";
import { NavigationItem } from "@/lib/rbac/navigation/navigation-config";
import { Session } from "@/core/session";

interface RBACContextValue {
  session: Session | null;

  /** Does the user have this permission? */
  can: (permission: Permission) => boolean;

  /** Does the user have any of these permissions? */
  canAny: (permissions: Permission[]) => boolean;

  /** Does the user have all of these permissions? */
  canAll: (permissions: Permission[]) => boolean;

  /** Can the user perform this action (with optional context)? */
  canDo: (
    action: ActionPermission,
    context?: Partial<ActionContext>
  ) => boolean;

  /** Navigation filtered for the current role */
  navigation: NavigationItem[];
}

export const RBACContext = createContext<RBACContextValue | null>(null);

export function useRBACContext(): RBACContextValue {
  const ctx = useContext(RBACContext);
  if (!ctx) {
    throw new Error("[useRBACContext]: debe usarse dentro de <RBACProvider>");
  }
  return ctx;
}
