import { Elysia, t } from "elysia";

import { errorHandler } from "@/app/api/[[...slugs]]/error-handler";
import { ServiceError } from "@/core/errors";
import { trustedClientIp } from "@/models/auth/trusted-client-ip";
import { DemoService } from "@/models/demo/mvc/service";
import { sessionCookieOptions } from "@/server/auth/session-cookie";
import { authPlugin } from "@/server/plugins/auth";

const DEMO_SESSION_SECONDS = 2 * 60 * 60;

export const demoController = new Elysia({
  prefix: "/demo",
  detail: {
    tags: ["Demo"],
    description: "Sesiones temporales de demostración.",
  },
})
  .onError(errorHandler)
  .use(authPlugin)
  .post(
    "/start",
    async (ctx) => {
      if (ctx.session) {
        if (!ctx.session.isDemo || ctx.session.demoExpiresAt === undefined)
          throw new ServiceError("Cierra tu sesión para iniciar la demostración");

        return {
          demo: true,
          expiresAt: new Date(ctx.session.demoExpiresAt).toISOString(),
        };
      }

      const created = await DemoService.create(trustedClientIp(ctx.request));
      const token = await ctx.jwt.sign({
        userId: created.id,
        email: created.email,
        name: created.name,
        sessionVersion: 0,
        companyId: created.companyId,
        role: created.role,
        exp: Math.floor(created.expiresAt.getTime() / 1000),
      });
      ctx.cookie.session.set({
        value: token,
        ...sessionCookieOptions(ctx.request, DEMO_SESSION_SECONDS),
      });

      return {
        demo: true,
        expiresAt: created.expiresAt.toISOString(),
      };
    },
    {
      cookie: t.Cookie({ session: t.Optional(t.String()) }),
      detail: {
        summary: "Iniciar una demo temporal",
        description: "Crea un tenant aislado con datos ficticios.",
      },
    }
  );
