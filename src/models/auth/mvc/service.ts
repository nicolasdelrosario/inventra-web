import bcrypt from "bcryptjs";
import crypto from "crypto";
import { and, eq, gt } from "drizzle-orm";

import { ServiceError } from "@/core/errors";
import { Session } from "@/core/session";
import {
  LoginSchema,
  RegisterSchema,
  ResetPasswordSchema,
} from "@/models/auth/schemas";
import { db } from "@/server/db";
import { companies, memberships, usuarios } from "@/server/db/schema";

export abstract class AuthService {
  static async register(data: RegisterSchema) {
    const [existing] = await db
      .select({ id: usuarios.id })
      .from(usuarios)
      .where(eq(usuarios.email, data.email))
      .limit(1);

    if (existing) {
      throw new ServiceError("El correo electrónico ya está en uso", {
        cause: { email: data.email },
      });
    }

    const hashedPassword = await bcrypt.hash(data.password, 10);

    const [user] = await db
      .insert(usuarios)
      .values({ ...data, password: hashedPassword })
      .returning({
        userId: usuarios.id,
        email: usuarios.email,
        name: usuarios.name,
      });

    return user;
  }

  static async login(
    data: LoginSchema
  ): Promise<Session & { companiesCount: number }> {
    const [user] = await db
      .select()
      .from(usuarios)
      .where(eq(usuarios.email, data.email))
      .limit(1);

    if (!user) {
      throw new ServiceError("Credenciales inválidas");
    }

    const ok = await bcrypt.compare(data.password, user.password);
    if (!ok) {
      throw new ServiceError("Credenciales inválidas");
    }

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
      companyId: activeCompany?.companyId,
      role: activeCompany?.role,
      companiesCount: userCompanies.length,
    };
  }

  static async switchCompany(
    userId: string,
    companyId: string
  ): Promise<Session> {
    const [membership] = await db
      .select({
        role: memberships.role,
      })
      .from(memberships)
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

    if (!membership) {
      throw new ServiceError("No tienes acceso a esta empresa", {
        cause: { userId, companyId },
      });
    }

    const [user] = await db
      .select({ name: usuarios.name, email: usuarios.email })
      .from(usuarios)
      .where(eq(usuarios.id, userId))
      .limit(1);

      if (!user) {
        throw new ServiceError("Usuario no encontrado");
      }

    return {
      userId,
      email: user.email,
      name: user.name,
      companyId,
      role: membership.role,
    };
  }

  static async getUserCompanies(userId: string) {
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
      .from(usuarios)
      .where(eq(usuarios.email, email))
      .limit(1);

    if (!user) {
      // We won't reveal if email exists
      return;
    }

    const token = crypto.randomBytes(32).toString("hex");
    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
    const expires = new Date(Date.now() + 3600000);

    await db
      .update(usuarios)
      .set({
        resetPasswordToken: tokenHash,
        resetPasswordExpires: expires,
      })
      .where(eq(usuarios.id, user.id));

    // Here we would send an email with the token
    // For now, we'll just return it so it can be used during testing
    return token;
  }

  static async resetPassword(data: ResetPasswordSchema) {
    const tokenHash = crypto
      .createHash("sha256")
      .update(data.token)
      .digest("hex");

    const [user] = await db
      .select({ id: usuarios.id })
      .from(usuarios)
      .where(
        and(
          eq(usuarios.resetPasswordToken, tokenHash),
          gt(usuarios.resetPasswordExpires, new Date())
        )
      )
      .limit(1);

    if (!user) {
      throw new ServiceError("Token inválido o expirado");
    }

    const hashedPassword = await bcrypt.hash(data.password, 10);

    await db
      .update(usuarios)
      .set({
        password: hashedPassword,
        resetPasswordToken: null,
        resetPasswordExpires: null,
      })
      .where(eq(usuarios.id, user.id));
  }

  static async getUserById(id: string) {
    const [user] = await db
      .select({
        id: usuarios.id,
        name: usuarios.name,
        paternalLastName: usuarios.paternalLastName,
        maternalLastName: usuarios.maternalLastName,
        avatar: usuarios.avatar,
        email: usuarios.email,
      })
      .from(usuarios)
      .where(eq(usuarios.id, id))
      .limit(1);

      if (!user) {
        throw new ServiceError("Usuario no encontrado");
      }

    return user;
  }
}
