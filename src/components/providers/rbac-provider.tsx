"use client";

import { ReactNode } from "react";

import { Permission } from "@/lib/rbac/permissions";

import {
  hasPermission,
  hasAnyPermission,
  hasAllPermissions,
} from "@/lib/rbac/roles";

import {
  ActionPermission,
  ActionContext,
  hasActionPermission,
} from "@/lib/rbac/action-permissions";

import { getNavigationForRole } from "@/lib/rbac/navigation/navigation-utils";

import { RBACContext } from "@/models/auth/components/rbac-context";
import { Session } from "@/core/session";

interface RBACProviderProps {
  session: Session;
  children: ReactNode;
}

export function RBACProvider({ session, children }: RBACProviderProps) {
  const can = (permission: Permission): boolean => {
    if (!session?.role) return false;

    return hasPermission(session.role, permission);
  };

  const canAny = (permissions: Permission[]): boolean => {
    if (!session?.role) return false;

    return hasAnyPermission(session.role, permissions);
  };

  const canAll = (permissions: Permission[]): boolean => {
    if (!session?.role) return false;

    return hasAllPermissions(session.role, permissions);
  };

  const canDo = (
    action: ActionPermission,
    contextOverrides?: Partial<ActionContext>
  ): boolean => {
    if (!session?.role) return false;

    const ctx: ActionContext = {
      currentUserId: session.userId,
      userRole: session.role,
      userCompanyId: session.companyId,
      ...contextOverrides,
    };

    return hasActionPermission(session.role, action, ctx);
  };

  const navigation = session?.role ? getNavigationForRole(session.role) : [];

  return (
    <RBACContext.Provider
      value={{ session, can, canAny, canAll, canDo, navigation }}
    >
      {children}
    </RBACContext.Provider>
  );
}
