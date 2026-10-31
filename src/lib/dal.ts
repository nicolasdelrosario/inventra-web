import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

import { Routes } from "@/core/routes";
import {
  AuthSession,
  authSessionSchema,
  Session,
} from "@/core/session";
import { verifyToken } from "@/lib/jwt";
import { Permission } from "@/lib/rbac/permissions";
import { hasPermission } from "@/lib/rbac/roles";
import { resolveSession } from "@/server/auth/session";

/**
 * Gets the session from the cookie. Returns `Session` or `null` — DOES NOT redirect.
 * Use this when you only need to know if there is a session without forcing a redirect
 * (e.g., show conditional UI in a public server component).
 */
export const getSession = cache(async (): Promise<Session | null> => {
  const token = (await cookies()).get("session")?.value;
  if (!token) return null;

  const payload = await verifyToken(token);
  return resolveSession(payload);
});

/**
 * Gets the session and redirects to login if it does not exist or is invalid.
 * Use this in protected layouts and pages.
 */
export const verifySession = cache(async (permission?: Permission): Promise<AuthSession> => {
  const session = await getSession();

  const result = authSessionSchema.safeParse(session);

  if (!result.success) redirect(Routes.login.path);

  if (permission && !hasPermission(result.data.role, permission))
    redirect(Routes.login.path);

  return result.data;
});
