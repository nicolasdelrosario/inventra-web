import { and, eq } from "drizzle-orm";

import {
  isSessionVersionCurrent,
  Session,
  sessionSchema,
} from "@/core/session";
import { db } from "@/server/db";
import { companies, demoSpaces, memberships, users } from "@/server/db/schema";

export async function resolveSession(
  payload: unknown
): Promise<Session | null> {
  const parsed = sessionSchema.safeParse(payload);
  if (!parsed.success) return null;

  const [user] = await db
    .select({
      id: users.id,
      email: users.email,
      name: users.name,
      isActive: users.isActive,
      sessionVersion: users.sessionVersion,
    })
    .from(users)
    .where(eq(users.id, parsed.data.userId))
    .limit(1);

  if (
    !user?.isActive ||
    !isSessionVersionCurrent(parsed.data.sessionVersion, user.sessionVersion)
  )
    return null;

  const session: Session = {
    userId: user.id,
    email: user.email,
    name: user.name,
    sessionVersion: user.sessionVersion,
  };

  if (!parsed.data.companyId) return session;

  const [membership] = await db
    .select({
      companyId: memberships.companyId,
      role: memberships.role,
      demoExpiresAt: demoSpaces.expiresAt,
    })
    .from(memberships)
    .innerJoin(companies, eq(companies.id, memberships.companyId))
    .leftJoin(demoSpaces, eq(demoSpaces.companyId, companies.id))
    .where(
      and(
        eq(memberships.userId, user.id),
        eq(memberships.companyId, parsed.data.companyId),
        eq(memberships.isActive, true),
        eq(companies.isActive, true)
      )
    )
    .limit(1);

  if (membership) {
    if (membership.demoExpiresAt && membership.demoExpiresAt <= new Date())
      return null;

    session.companyId = membership.companyId;
    session.role = membership.role;
    if (membership.demoExpiresAt) {
      session.isDemo = true;
      session.demoExpiresAt = membership.demoExpiresAt.getTime();
    }
  }

  return session;
}
