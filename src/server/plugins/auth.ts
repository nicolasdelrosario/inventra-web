import { Elysia, type Context } from "elysia";

import { jwtPlugin } from "@/server/plugins/jwt";
import { Session, sessionSchema } from "@/core/session";

import { Permission } from "@/lib/rbac/permissions";
import { hasPermission } from "@/lib/rbac/roles";

type AuthContext = Context & {
  session: Session | null;
};

export const authPlugin = new Elysia({ name: "auth-plugin" })
  .use(jwtPlugin)
  .derive(
    { as: "scoped" },
    async ({
      jwt,
      cookie: { session: sessionCookie },
    }): Promise<{ session: Session | null }> => {
      const token = sessionCookie.value;
      if (typeof token !== "string") return { session: null };

      const payload = await jwt.verify(token);
      if (!payload) return { session: null };

      const result = sessionSchema.safeParse(payload);
      if (!result.success) return { session: null };

      return { session: result.data };
    }
  )
  .macro(({ onBeforeHandle }) => ({
    requirePermission(permission: Permission) {
      onBeforeHandle(({ session, set }: AuthContext) => {
        if (!session) {
          set.status = 401;
          return { message: "No autenticado" };
        }
        if (!session.role || !hasPermission(session.role, permission)) {
          set.status = 403;
          return { message: "No tienes permiso para realizar esta acción" };
        }
      });
    },
    requireAuth(value: boolean) {
      if (!value) return;
      onBeforeHandle(({ session, set }: AuthContext) => {
        if (!session) {
          set.status = 401;
          return { message: "No autenticado" };
        }
      });
    },
  }));
