import { Elysia } from "elysia";

import { ConflictError } from "@/core/errors";
import { Session } from "@/core/session";
import { Permission } from "@/lib/rbac/permissions";
import { hasPermission } from "@/lib/rbac/roles";
import {
  WORKSPACE_CHANGED,
  WORKSPACE_CHANGED_MESSAGE,
  WORKSPACE_HEADER,
  workspaceSessionKey,
} from "@/lib/workspace-session";
import { resolveSession } from "@/server/auth/session";
import { jwtPlugin } from "@/server/plugins/jwt";

export const authPlugin = new Elysia({ name: "auth-plugin" })
  .use(jwtPlugin)
  .derive(
    { as: "scoped" },
    async ({
      jwt,
      request,
      cookie: { session: sessionCookie },
    }): Promise<{ session: Session | null }> => {
      const token = sessionCookie?.value;
      const payload = typeof token === "string" ? await jwt.verify(token) : null;
      const session = payload ? await resolveSession(payload) : null;
      const expected = request.headers.get(WORKSPACE_HEADER);
      if (expected !== null && expected !== workspaceSessionKey(session)) {
        throw new ConflictError(WORKSPACE_CHANGED_MESSAGE, WORKSPACE_CHANGED);
      }

      return { session };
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
