import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { verifyToken } from "@/lib/jwt";
import { Routes } from "@/core/routes";
import { Session, sessionSchema } from "@/core/session";

/**
 * Gets the session from the cookie. Returns `Session` or `null` — DOES NOT redirect.
 * Use this when you only need to know if there is a session without forcing a redirect
 * (e.g., show conditional UI in a public server component).
 */
export const getSession = cache(async (): Promise<Session | null> => {
  const token = (await cookies()).get("session")?.value;
  if (!token) return null;

  const payload = await verifyToken(token);
  const result = sessionSchema.safeParse(payload);
  if (!result.success) return null;

  return result.data;
});

/**
 * Gets the session and redirects to login if it does not exist or is invalid.
 * Use this in protected layouts and pages.
 */
export const verifySession = cache(async (): Promise<Session> => {
  const session = await getSession();

  if (!session) redirect(Routes.login.path);

  return session;
});
