import { createHmac } from "node:crypto";

import bcrypt from "bcryptjs";
import crypto from "crypto";
import { and, asc, eq, gt, inArray, notExists, sql } from "drizzle-orm";

import { RateLimitError, ServiceError } from "@/core/errors";
import { Session } from "@/core/session";
import { env } from "@/env.mjs";
import { sendRecoveryEmail } from "@/models/auth/recovery-email";
import {
  LoginSchema,
  RegisterSchema,
  ResetPasswordSchema,
} from "@/models/auth/schemas";
import { db } from "@/server/db";
import {
  companies,
  demoSpaces,
  memberships,
  passwordRecoveryRateEvents,
  users,
} from "@/server/db/schema";

const RECOVERY_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;

export class RecoveryRateLimitError extends ServiceError {
  constructor() {
    super("Token inválido o expirado");
  }
}

function loginKey(scope: "email-ip" | "ip", email: string, ip: string) {
  return createHmac("sha256", env.JWT_SECRET)
    .update(`login:${scope}:${scope === "ip" ? ip : `${email}:${ip}`}`)
    .digest("hex");
}

function recoveryKey(scope: "email" | "ip" | "reset-ip", value: string) {
  return createHmac("sha256", env.JWT_SECRET)
    .update(`${scope}:${value}`)
    .digest("hex");
}

async function consumeRecoveryLimits(limits: { key: string; limit: number }[]) {
  return db.transaction(async (tx) => {
    const ordered = [...limits].sort((left, right) =>
      left.key < right.key ? -1 : left.key > right.key ? 1 : 0
    );
    for (const { key } of ordered)
      await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${key}))`);

    const [{ now: rawNow }] = (
      await tx.execute(sql`SELECT clock_timestamp() AS now`)
    ).rows as [{ now: Date | string }];
    const now = rawNow instanceof Date ? rawNow : new Date(rawNow);
    const cutoff = new Date(now.getTime() - RECOVERY_WINDOW_MS);
    const keys = ordered.map(({ key }) => key);
    await tx
      .delete(passwordRecoveryRateEvents)
      .where(sql`${passwordRecoveryRateEvents.createdAt} <= ${cutoff}`);
    const counts = await tx
      .select({
        key: passwordRecoveryRateEvents.key,
        count: sql<number>`count(*)::int`,
      })
      .from(passwordRecoveryRateEvents)
      .where(
        and(
          inArray(passwordRecoveryRateEvents.key, keys),
          gt(passwordRecoveryRateEvents.createdAt, cutoff)
        )
      )
      .groupBy(passwordRecoveryRateEvents.key);
    const countByKey = new Map(counts.map(({ key, count }) => [key, count]));
    const allowed = ordered.every(
      ({ key, limit }) => (countByKey.get(key) ?? 0) < limit
    );

    const belowLimit = ordered.filter(
      ({ key, limit }) => (countByKey.get(key) ?? 0) < limit
    );
    if (belowLimit.length)
      await tx
        .insert(passwordRecoveryRateEvents)
        .values(belowLimit.map(({ key }) => ({ key, createdAt: now })));
    return allowed;
  });
}

export abstract class AuthService {
  static async register(data: RegisterSchema) {
    const email = data.email.trim().toLowerCase();
    const hashedPassword = await bcrypt.hash(data.password, 10);
    return db.transaction(async (tx) => {
      await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${email}))`);
      const matches = await tx
        .select({ id: users.id })
        .from(users)
        .where(sql`lower(${users.email}) = ${email}`)
        .limit(2);
      if (matches.length)
        throw new ServiceError("El correo electrónico ya está en uso");

      const [user] = await tx
        .insert(users)
        .values({ ...data, email, password: hashedPassword })
        .returning({
          userId: users.id,
          email: users.email,
          name: users.name,
        });
      return user;
    });
  }

  static async login(
    data: LoginSchema,
    ip: string | null
  ): Promise<Session & { companiesCount: number }> {
    const result = await db.transaction(async (tx) => {
      const keys = ip
        ? [
            { key: loginKey("email-ip", data.email, ip), limit: 5 },
            { key: loginKey("ip", data.email, ip), limit: 50 },
          ].sort((left, right) => left.key.localeCompare(right.key))
        : [];
      for (const { key } of keys)
        await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${key}))`);

      const [{ now: rawNow }] = (
        await tx.execute(sql`SELECT clock_timestamp() AS now`)
      ).rows as [{ now: Date | string }];
      const now = rawNow instanceof Date ? rawNow : new Date(rawNow);
      const cutoff = new Date(now.getTime() - LOGIN_WINDOW_MS);
      if (keys.length) {
        await tx
          .delete(passwordRecoveryRateEvents)
          .where(sql`${passwordRecoveryRateEvents.createdAt} <= ${cutoff}`);
      }
      const counts = keys.length
        ? await tx
            .select({
              key: passwordRecoveryRateEvents.key,
              count: sql<number>`count(*)::int`,
              oldest: sql<Date>`min(${passwordRecoveryRateEvents.createdAt})`,
            })
            .from(passwordRecoveryRateEvents)
            .where(
              and(
                inArray(
                  passwordRecoveryRateEvents.key,
                  keys.map(({ key }) => key)
                ),
                gt(passwordRecoveryRateEvents.createdAt, cutoff)
              )
            )
            .groupBy(passwordRecoveryRateEvents.key)
        : [];
      const countByKey = new Map(counts.map((item) => [item.key, item]));
      const exceeded = keys.filter(
        ({ key, limit }) => (countByKey.get(key)?.count ?? 0) >= limit
      );
      if (exceeded.length) {
        const retryAt = Math.max(
          ...exceeded.map(({ key }) => {
            const oldest = countByKey.get(key)?.oldest;
            return (
              (oldest instanceof Date ? oldest : new Date(oldest!)).getTime() +
              LOGIN_WINDOW_MS
            );
          })
        );
        return {
          rateLimited: Math.max(1, Math.ceil((retryAt - now.getTime()) / 1000)),
        };
      }

      const matches = await tx
        .select()
        .from(users)
        .where(sql`lower(${users.email}) = ${data.email}`)
        .limit(2);
      const user = matches.length === 1 ? matches[0] : undefined;
      const ok = user
        ? await bcrypt.compare(data.password, user.password)
        : false;
      if (!user || !ok || !user.isActive) {
        if (keys.length)
          await tx
            .insert(passwordRecoveryRateEvents)
            .values(keys.map(({ key }) => ({ key, createdAt: now })));
        return { invalid: true };
      }

      const userCompanies = await tx
        .select({ companyId: memberships.companyId, role: memberships.role })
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
    });

    if ("rateLimited" in result)
      throw new RateLimitError(result.rateLimited ?? 1);
    if ("invalid" in result) throw new ServiceError("Credenciales inválidas");
    return result;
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
      )
      .orderBy(asc(companies.name), asc(companies.id));
  }

  static async forgotPassword(email: string, ip: string | null) {
    if (!ip) return;
    const normalizedEmail = email.trim().toLowerCase();
    const [demoUser] = await db
      .select({ id: users.id })
      .from(users)
      .innerJoin(memberships, eq(memberships.userId, users.id))
      .innerJoin(demoSpaces, eq(demoSpaces.companyId, memberships.companyId))
      .where(sql`lower(${users.email}) = ${normalizedEmail}`)
      .limit(1);
    if (demoUser) return;

    const allowed = await consumeRecoveryLimits([
      { key: recoveryKey("email", normalizedEmail), limit: 5 },
      { key: recoveryKey("ip", ip), limit: 20 },
    ]);
    const token = crypto.randomBytes(32).toString("hex");
    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
    const expires = new Date(Date.now() + 3600000);

    const matches = allowed
      ? await db
          .select({ id: users.id, email: users.email })
          .from(users)
          .where(sql`lower(${users.email}) = ${normalizedEmail}`)
          .limit(2)
      : [];
    const [user] =
      matches.length === 1
        ? await db
            .update(users)
            .set({
              resetPasswordToken: tokenHash,
              resetPasswordExpires: expires,
            })
            .where(eq(users.id, matches[0]!.id))
            .returning({ email: users.email })
        : [];

    if (!user) return;
    return async () => {
      try {
        await sendRecoveryEmail(user.email, token);
      } catch {
        console.error("password_recovery_email_failed");
      }
    };
  }

  static async resetPassword(data: ResetPasswordSchema, ip: string | null) {
    const invalidToken = () => new ServiceError("Token inválido o expirado");
    if (!ip) throw invalidToken();
    let allowed: boolean;
    try {
      allowed = await consumeRecoveryLimits([
        { key: recoveryKey("reset-ip", ip), limit: 20 },
      ]);
    } catch {
      console.error("password_recovery_limit_failed");
      throw new RecoveryRateLimitError();
    }
    if (!allowed) throw new RecoveryRateLimitError();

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
          gt(users.resetPasswordExpires, new Date()),
          notExists(
            db
              .select({ companyId: demoSpaces.companyId })
              .from(memberships)
              .innerJoin(
                demoSpaces,
                eq(demoSpaces.companyId, memberships.companyId)
              )
              .where(eq(memberships.userId, users.id))
          )
        )
      )
      .returning({ id: users.id });

    if (!user) throw invalidToken();
  }
}
