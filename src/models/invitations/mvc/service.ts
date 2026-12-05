import { createHash, randomBytes } from "node:crypto";

import bcrypt from "bcryptjs";
import { and, desc, eq, isNull, sql } from "drizzle-orm";

import { ServiceError } from "@/core/errors";
import type { Session } from "@/core/session";
import { canGrantRole } from "@/lib/rbac/membership-policy";
import { Permission } from "@/lib/rbac/permissions";
import { ROLE_PERMISSIONS } from "@/lib/rbac/roles";
import { writeAuditEvent } from "@/models/audit/mvc/service";
import { sendMembershipInvitation } from "@/models/invitations/email";
import type {
  AcceptInvitationSchema,
  CreateInvitationSchema,
} from "@/models/invitations/schemas";
import { db } from "@/server/db";
import {
  companies,
  membershipInvitations,
  memberships,
  users,
} from "@/server/db/schema";

const INVITATION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const INVITATIONS_PAGE_SIZE = 10;
const INVALID_INVITATION = "La invitación no es válida o venció.";

function tokenHash(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

type InvitationActor = Pick<Session, "userId" | "sessionVersion" | "isDemo">;
type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

async function validateInviter(
  tx: Transaction,
  companyId: string,
  actor: InvitationActor
) {
  const [company] = await tx
    .select({ active: companies.isActive })
    .from(companies)
    .where(eq(companies.id, companyId))
    .for("update");
  const [user] = await tx
    .select({ active: users.isActive, version: users.sessionVersion })
    .from(users)
    .where(eq(users.id, actor.userId))
    .for("update");
  const [membership] = await tx
    .select({ role: memberships.role, active: memberships.isActive })
    .from(memberships)
    .where(
      and(
        eq(memberships.companyId, companyId),
        eq(memberships.userId, actor.userId)
      )
    )
    .for("update");
  if (
    !company?.active ||
    !user?.active ||
    user.version !== actor.sessionVersion ||
    !membership?.active
  )
    throw new ServiceError("Sesión o membresía no vigente");
  if (!ROLE_PERMISSIONS[membership.role].includes(Permission.INVITE_USER))
    throw new ServiceError("No tienes permiso para invitar trabajadores");
  return membership.role;
}

export abstract class InvitationsService {
  static async getPage(companyId: string, page: number) {
    const rows = await db.select({
      id: membershipInvitations.id,
      email: membershipInvitations.email,
      role: membershipInvitations.role,
      expiresAt: membershipInvitations.expiresAt,
      acceptedAt: membershipInvitations.acceptedAt,
      revokedAt: membershipInvitations.revokedAt,
    })
      .from(membershipInvitations)
      .where(eq(membershipInvitations.companyId, companyId))
      .orderBy(desc(membershipInvitations.createdAt), desc(membershipInvitations.id))
      .limit(INVITATIONS_PAGE_SIZE + 1)
      .offset((page - 1) * INVITATIONS_PAGE_SIZE);
    const now = new Date();
    return {
      hasNext: rows.length > INVITATIONS_PAGE_SIZE,
      invitations: rows.slice(0, INVITATIONS_PAGE_SIZE).map(({ id, email, role, expiresAt, acceptedAt, revokedAt }) => ({
        id,
        email,
        role,
        status: acceptedAt ? "accepted" as const : revokedAt ? "revoked" as const :
          expiresAt <= now ? "expired" as const : "pending" as const,
        statusDate: acceptedAt ?? revokedAt ?? expiresAt,
      })),
    };
  }

  static async create(
    companyId: string,
    actor: InvitationActor,
    input: CreateInvitationSchema
  ) {
    if (actor.isDemo)
      throw new ServiceError(
        "Las invitaciones están deshabilitadas en la demo"
      );

    const email = input.email.trim().toLowerCase();
    const token = randomBytes(32).toString("base64url");
    const invitation = await db.transaction(async (tx) => {
      const actorRole = await validateInviter(tx, companyId, actor);
      if (!canGrantRole(actorRole, input.role))
        throw new ServiceError("No puedes asignar ese rol");

      await tx.execute(
        sql`SELECT pg_advisory_xact_lock(hashtext(${`${companyId}:${email}`}))`
      );
      const matchingUsers = await tx
        .select({ id: users.id })
        .from(users)
        .where(sql`lower(${users.email}) = ${email}`)
        .limit(2);
      if (matchingUsers.length > 1)
        throw new ServiceError(
          "No se puede invitar este correo; contacta al administrador"
        );
      if (matchingUsers[0]) {
        const [existingMembership] = await tx
          .select({ id: memberships.id })
          .from(memberships)
          .where(
            and(
              eq(memberships.companyId, companyId),
              eq(memberships.userId, matchingUsers[0].id)
            )
          )
          .limit(1);
        if (existingMembership)
          throw new ServiceError("Esta persona ya pertenece a la empresa");
      }

      const now = new Date();
      await tx
        .update(membershipInvitations)
        .set({ revokedAt: now, updatedAt: now })
        .where(
          and(
            eq(membershipInvitations.companyId, companyId),
            eq(membershipInvitations.email, email),
            isNull(membershipInvitations.acceptedAt),
            isNull(membershipInvitations.revokedAt)
          )
        );
      const [company] = await tx
        .select({ name: companies.name })
        .from(companies)
        .where(eq(companies.id, companyId));
      const [created] = await tx
        .insert(membershipInvitations)
        .values({
          companyId,
          email,
          role: input.role,
          tokenHash: tokenHash(token),
          invitedByUserId: actor.userId,
          expiresAt: new Date(now.getTime() + INVITATION_TTL_MS),
        })
        .returning({ id: membershipInvitations.id });
      if (!created || !company)
        throw new ServiceError("No se pudo crear la invitación");
      return { id: created.id, companyName: company.name };
    });

    try {
      await sendMembershipInvitation(email, token, invitation.companyName);
    } catch {
      await db
        .update(membershipInvitations)
        .set({ revokedAt: new Date(), updatedAt: new Date() })
        .where(
          and(
            eq(membershipInvitations.id, invitation.id),
            isNull(membershipInvitations.acceptedAt)
          )
        );
      throw new ServiceError(
        "No se pudo enviar el correo de invitación. Puedes volver a intentarlo."
      );
    }
    return {
      email,
      role: input.role,
      expiresAt: new Date(Date.now() + INVITATION_TTL_MS),
    };
  }

  static async getByToken(token: string) {
    const [invitation] = await db
      .select({
        email: membershipInvitations.email,
        role: membershipInvitations.role,
        expiresAt: membershipInvitations.expiresAt,
        companyName: companies.name,
      })
      .from(membershipInvitations)
      .innerJoin(companies, eq(companies.id, membershipInvitations.companyId))
      .where(
        and(
          eq(membershipInvitations.tokenHash, tokenHash(token)),
          isNull(membershipInvitations.acceptedAt),
          isNull(membershipInvitations.revokedAt),
          sql`${membershipInvitations.expiresAt} > now()`,
          eq(companies.isActive, true)
        )
      )
      .limit(1);
    if (!invitation) return null;
    const matchingUsers = await db
      .select({ id: users.id })
      .from(users)
      .where(sql`lower(${users.email}) = ${invitation.email}`)
      .limit(2);
    return { ...invitation, existingAccount: matchingUsers.length === 1 };
  }

  static async accept(
    token: string,
    session: Session | null,
    input: AcceptInvitationSchema
  ) {
    if (session?.isDemo)
      throw new ServiceError(
        "Las invitaciones están deshabilitadas en la demo"
      );

    return db.transaction(async (tx) => {
      const [invitation] = await tx
        .select()
        .from(membershipInvitations)
        .where(eq(membershipInvitations.tokenHash, tokenHash(token)))
        .for("update");
      const now = new Date();
      if (
        !invitation ||
        invitation.acceptedAt ||
        invitation.revokedAt ||
        invitation.expiresAt <= now
      )
        throw new ServiceError(INVALID_INVITATION);
      const [company] = await tx
        .select({ active: companies.isActive })
        .from(companies)
        .where(eq(companies.id, invitation.companyId));
      if (!company?.active) throw new ServiceError(INVALID_INVITATION);

      const matches = await tx
        .select()
        .from(users)
        .where(sql`lower(${users.email}) = ${invitation.email}`)
        .limit(2)
        .for("update");
      if (matches.length > 1) throw new ServiceError(INVALID_INVITATION);
      let user = matches[0];
      if (user) {
        if (
          !session ||
          session.userId !== user.id ||
          session.email.trim().toLowerCase() !== invitation.email ||
          !user.isActive ||
          session.sessionVersion !== user.sessionVersion
        )
          throw new ServiceError(
            "Inicia sesión con el correo invitado para aceptar la invitación."
          );
      } else {
        if (
          session ||
          !input.name ||
          !input.paternalLastName ||
          !input.maternalLastName ||
          !input.password
        )
          throw new ServiceError(INVALID_INVITATION);
        const [created] = await tx
          .insert(users)
          .values({
            name: input.name,
            paternalLastName: input.paternalLastName,
            maternalLastName: input.maternalLastName,
            email: invitation.email,
            password: await bcrypt.hash(input.password, 10),
          })
          .returning();
        if (!created) throw new ServiceError("No se pudo crear la cuenta");
        user = created;
      }

      const [existingMembership] = await tx
        .select({ id: memberships.id })
        .from(memberships)
        .where(
          and(
            eq(memberships.companyId, invitation.companyId),
            eq(memberships.userId, user.id)
          )
        )
        .limit(1);
      if (existingMembership)
        throw new ServiceError("Esta persona ya pertenece a la empresa");

      const [membership] = await tx
        .insert(memberships)
        .values({
          companyId: invitation.companyId,
          userId: user.id,
          role: invitation.role,
          isActive: true,
        })
        .returning();
      if (!membership)
        throw new ServiceError("No se pudo activar la membresía");
      await tx
        .update(membershipInvitations)
        .set({ acceptedAt: now, updatedAt: now })
        .where(eq(membershipInvitations.id, invitation.id));
      await writeAuditEvent({
        tx,
        companyId: invitation.companyId,
        actor: { type: "user", id: user.id },
        action: "create",
        entityType: "memberships",
        entityId: membership.id,
        before: null,
        after: { ...membership, invitationId: invitation.id },
      });
      return { accountCreated: matches.length === 0 };
    });
  }
}
