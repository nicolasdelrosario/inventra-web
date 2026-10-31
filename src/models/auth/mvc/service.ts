import bcrypt from "bcryptjs";
import crypto from "crypto";
import { and, eq, gt, sql } from "drizzle-orm";

import { ServiceError } from "@/core/errors";
import { Session } from "@/core/session";
import {
  LoginSchema,
  RegisterSchema,
  ResetPasswordSchema,
} from "@/models/auth/schemas";
import { db } from "@/server/db";
import { companies, memberships, users } from "@/server/db/schema";

export abstract class AuthService {
  static async register(data: RegisterSchema) {
    const [existing] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, data.email))
      .limit(1);

    if (existing) {
      throw new ServiceError("El correo electrónico ya está en uso", {
        cause: { email: data.email },
      });
    }

    const hashedPassword = await bcrypt.hash(data.password, 10);

    const [user] = await db
      .insert(users)
      .values({ ...data, password: hashedPassword })
      .returning({
        userId: users.id,
        email: users.email,
        name: users.name,
      });

    return user;
  }

  static async login(
    data: LoginSchema
  ): Promise<Session & { companiesCount: number }> {
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.email, data.email))
      .limit(1);

    if (!user) {
      throw new ServiceError("Credenciales inválidas");
    }

    const ok = await bcrypt.compare(data.password, user.password);

    if (!ok) throw new ServiceError("Credenciales inválidas");
    if (!user.isActive) throw new ServiceError("Cuenta desactivada");

    const userCompanies = await db
      .select({
        companyId: memberships.companyId,
        role: memberships.role,
      })
      .from(memberships)
      .innerJoin(companies, eq(companies.id, memberships.companyId))
      .where(
        and(
          eq(memberships.userId, user.id),
          eq(memberships.isActive, true),
          eq(companies.isActive, true)
        )
      );

    const activeCompany =
      userCompanies.length === 1 ? userCompanies[0] : undefined;

    return {
      userId: user.id,
      email: user.email,
      name: user.name,
      sessionVersion: user.sessionVersion,
      companyId: activeCompany?.companyId,
      role: activeCompany?.role,
      companiesCount: userCompanies.length,
    };
  }

  static async switchCompany(
    userId: string,
    companyId: string
  ): Promise<Omit<Session, "sessionVersion">> {
    const [result] = await db
      .select({
        role: memberships.role,
        name: users.name,
        email: users.email,
      })
      .from(memberships)
      .innerJoin(users, eq(users.id, memberships.userId))
      .innerJoin(companies, eq(companies.id, memberships.companyId))
      .where(
        and(
          eq(memberships.userId, userId),
          eq(memberships.companyId, companyId),
          eq(memberships.isActive, true),
          eq(companies.isActive, true)
        )
      )
      .limit(1);

    if (!result)
      throw new ServiceError("No tienes acceso a esta empresa", {
        cause: { userId, companyId },
      });

    return {
      userId,
      email: result.email,
      name: result.name,
      companyId,
      role: result.role,
    };
  }

  static async getMyCompanies(userId: string) {
    return db
      .select({
        companyId: companies.id,
        companyName: companies.name,
        logoUrl: companies.logoUrl,
        role: memberships.role,
      })
      .from(memberships)
      .innerJoin(companies, eq(companies.id, memberships.companyId))
      .where(
        and(
          eq(memberships.userId, userId),
          eq(memberships.isActive, true),
          eq(companies.isActive, true)
        )
      );
  }

  static async forgotPassword(email: string) {
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (!user) {
      // We won't reveal if email exists
      return;
    }

    const token = crypto.randomBytes(32).toString("hex");
    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
    const expires = new Date(Date.now() + 3600000);

    await db
      .update(users)
      .set({
        resetPasswordToken: tokenHash,
        resetPasswordExpires: expires,
      })
      .where(eq(users.id, user.id));

    // Here we would send an email with the token
    // For now, we'll just return it so it can be used during testing
    return token;
  }

  static async resetPassword(data: ResetPasswordSchema) {
    const tokenHash = crypto
      .createHash("sha256")
      .update(data.token)
      .digest("hex");

    const hashedPassword = await bcrypt.hash(data.password, 10);

    const [user] = await db
      .update(users)
      .set({
        password: hashedPassword,
        resetPasswordToken: null,
        resetPasswordExpires: null,
        sessionVersion: sql`${users.sessionVersion} + 1`,
      })
      .where(
        and(
          eq(users.resetPasswordToken, tokenHash),
          gt(users.resetPasswordExpires, new Date())
        )
      )
      .returning({ id: users.id });

    if (!user) throw new ServiceError("Token inválido o expirado");
  }
}
