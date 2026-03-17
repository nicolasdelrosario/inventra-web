import { eq, and, gt } from "drizzle-orm";
import bcrypt from "bcryptjs";
import crypto from "crypto";

import { ServiceError } from "@/core/errors";
import { db } from "@/server/db";
import { usuarios } from "@/server/db/schema";
import { z } from "zod";
import { registerSchema, resetPasswordSchema } from "../schemas";

export abstract class AuthService {
  static async register(data: z.infer<typeof registerSchema>) {
    const existingUser = await db
      .select()
      .from(usuarios)
      .where(eq(usuarios.email, data.email))
      .limit(1);

    if (existingUser.length > 0) {
      throw new ServiceError(
        "El usuario ya existe con este correo electrónico",
        {
          cause: { email: data.email },
        }
      );
    }

    const hashedPassword = await bcrypt.hash(data.password, 10);

    const [user] = await db
      .insert(usuarios)
      .values({
        ...data,
        password: hashedPassword,
      })
      .returning();

    return user;
  }

  static async login(email: string, password: string) {
    const [user] = await db
      .select()
      .from(usuarios)
      .where(eq(usuarios.email, email))
      .limit(1);

    if (!user) {
      throw new ServiceError("Credenciales inválidas", {
        cause: { email },
      });
    }

    const ok = await bcrypt.compare(password, user.password);

    if (!ok) {
      throw new ServiceError("Credenciales inválidas", {
        cause: { email },
      });
    }

    return user;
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

  static async resetPassword(data: z.infer<typeof resetPasswordSchema>) {
    const tokenHash = crypto
      .createHash("sha256")
      .update(data.token)
      .digest("hex");

    const [user] = await db
      .select()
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
        email: usuarios.email,
      })
      .from(usuarios)
      .where(eq(usuarios.id, id))
      .limit(1);

    return user;
  }
}
