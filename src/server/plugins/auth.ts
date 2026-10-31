import { Elysia } from "elysia";

import { Session } from "@/core/session";
import { Permission } from "@/lib/rbac/permissions";
import { hasPermission } from "@/lib/rbac/roles";
import { resolveSession } from "@/server/auth/session";
import { jwtPlugin } from "@/server/plugins/jwt";

export const authPlugin = new Elysia({ name: "auth-plugin" })
  .use(jwtPlugin)
  .derive(
    { as: "scoped" },
    async ({
      jwt,
      cookie: { session: sessionCookie },
    }): Promise<{ session: Session | null }> => {
      const token = sessionCookie?.value;
      if (typeof token !== "string") return { session: null };

      const payload = await jwt.verify(token);
      if (!payload) return { session: null };

      return { session: await resolveSession(payload) };
    }
  )
  .macro({
    requirePermission: (permission: Permission) => ({
      beforeHandle({ session, status }) {
        if (!session) {
          return status(401, { message: "No autenticado" });
        }
        if (!session.role || !hasPermission(session.role, permission)) {
          return status(403, { message: "No tienes permiso para realizar esta acción" });
        }
      },
    }),
    requireAuth: (value: boolean) => ({
      beforeHandle({ session, status }) {
        if (value && !session) {
          return status(401, { message: "No autenticado" });
        }
      },
    }),
  });
