import { eq } from "drizzle-orm";

import { ServiceError } from "@/core/errors";
import type { Session } from "@/core/session";
import { db } from "@/server/db";
import { users } from "@/server/db/schema";

export abstract class AccountService {
  static async getProfile(userId: string) {
    const [user] = await db
      .select({
        name: users.name,
        paternalLastName: users.paternalLastName,
        maternalLastName: users.maternalLastName,
        email: users.email,
      })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);
    if (!user) throw new ServiceError("Usuario no encontrado");
    return user;
  }

  static async updateProfile(
    session: Pick<Session, "userId" | "sessionVersion" | "isDemo">,
    data: {
      name: string;
      paternalLastName: string;
      maternalLastName: string;
    }
  ) {
    if (session.isDemo)
      throw new ServiceError("El perfil no se puede modificar desde la demo");

    return db.transaction(async (tx) => {
      const [user] = await tx
        .select({
          isActive: users.isActive,
          sessionVersion: users.sessionVersion,
        })
        .from(users)
        .where(eq(users.id, session.userId))
        .for("update");
      if (!user?.isActive || user.sessionVersion !== session.sessionVersion)
        throw new ServiceError("Sesión no vigente");

      const [updated] = await tx
        .update(users)
        .set(data)
        .where(eq(users.id, session.userId))
        .returning({
          name: users.name,
          paternalLastName: users.paternalLastName,
          maternalLastName: users.maternalLastName,
          email: users.email,
        });
      if (!updated) throw new ServiceError("Usuario no encontrado");
      return updated;
    });
  }
}
