import { Elysia, t } from "elysia";
import { ReasonPhrases, StatusCodes } from "http-status-codes";
import { after } from "next/server";

import { errorHandler } from "@/app/api/[[...slugs]]/error-handler";
import { ServiceError } from "@/core/errors";
import { AuthService } from "@/models/auth/mvc/service";
import {
  forgotPasswordSchema,
  loginSchema,
  resetPasswordSchema,
} from "@/models/auth/schemas";
import { trustedClientIp } from "@/models/auth/trusted-client-ip";
import { sessionCookieOptions } from "@/server/auth/session-cookie";
import { authPlugin } from "@/server/plugins/auth";

const SESSION_SECONDS = 60 * 60 * 8;

export const authController = new Elysia({
  prefix: "/auth",
  detail: { tags: ["Auth"], description: "Autenticación de usuarios." },
})
  .onError(errorHandler)
  .use(authPlugin)

  .post(
    "/login",
    async (ctx) => {
      const result = await AuthService.login(
        ctx.body,
        trustedClientIp(ctx.request)
      );

      const token = await ctx.jwt.sign({
        userId: result.userId,
        email: result.email,
        name: result.name,
        sessionVersion: result.sessionVersion,
        companyId: result.companyId,
        role: result.role,
      });

      ctx.cookie.session.set({
        value: token,
        ...sessionCookieOptions(ctx.request, SESSION_SECONDS),
      });

      return ctx.status(200, {
        user: {
          userId: result.userId,
          email: result.email,
          name: result.name,
        },
        companiesCount: result.companiesCount,
      });
    },

    {
      body: loginSchema,
      cookie: t.Cookie({ session: t.Optional(t.String()) }),
      detail: {
        summary: "Iniciar sesión",
        description: "Autentica al usuario.",
      },
    }
  )

  .post(
    "/switch-company",
    async (ctx) => {
      if (!ctx.session) {
        return ctx.status(StatusCodes.UNAUTHORIZED, {
          message: ReasonPhrases.UNAUTHORIZED,
        });
      }

      const result = await AuthService.switchCompany(
        ctx.session.userId,
        ctx.body.companyId
      );

      const newToken = await ctx.jwt.sign({
        userId: result.userId,
        email: result.email,
        name: result.name,
        sessionVersion: ctx.session.sessionVersion,
        companyId: result.companyId,
        role: result.role,
      });

      ctx.cookie.session.set({
        value: newToken,
        ...sessionCookieOptions(ctx.request, SESSION_SECONDS),
      });

      return ctx.status(StatusCodes.OK, {
        companyId: result.companyId,
        role: result.role,
        userId: result.userId,
      });
    },
    {
      body: t.Object({ companyId: t.String({ format: "uuid" }) }),
      cookie: t.Cookie({ session: t.Optional(t.String()) }),
      detail: {
        summary: "Cambiar empresa activa",
        description: "Cambia la empresa activa del usuario autenticado.",
      },
    }
  )

  .get(
    "/my-companies",
    async (ctx) => {
      if (!ctx.session) {
        return ctx.status(StatusCodes.UNAUTHORIZED, {
          message: ReasonPhrases.UNAUTHORIZED,
        });
      }

      const companies = await AuthService.getMyCompanies(ctx.session.userId);

      return ctx.status(StatusCodes.OK as 200, companies);
    },
    {
      detail: {
        summary: "Listar mis empresas",
        description: "Lista las empresas a las que el usuario tiene acceso.",
      },
    }
  )

  .post(
    "/forgot-password",
    async (ctx) => {
      if (ctx.session?.isDemo)
        return ctx.status(StatusCodes.OK, {
          message: "Si corresponde, recibirás un enlace de recuperación",
        });

      let deliver: (() => Promise<void>) | undefined;
      try {
        deliver = await AuthService.forgotPassword(
          ctx.body.email,
          trustedClientIp(ctx.request)
        );
      } catch {
        console.error("password_recovery_request_failed");
      }
      try {
        after(async () => deliver?.());
      } catch {
        console.error("password_recovery_request_failed");
      }

      return ctx.status(StatusCodes.OK, {
        message: "Si corresponde, recibirás un enlace de recuperación",
      });
    },
    {
      body: forgotPasswordSchema,
      detail: {
        summary: "Recuperar contraseña",
        description:
          "Envía un enlace de recuperación de contraseña al correo del usuario.",
      },
    }
  )

  .post(
    "/reset-password",
    async (ctx) => {
      if (ctx.session?.isDemo)
        throw new ServiceError(
          "El cambio de contraseña está deshabilitado en la demo"
        );
      await AuthService.resetPassword(ctx.body, trustedClientIp(ctx.request));

      return ctx.status(StatusCodes.OK, {
        message: "Contraseña actualizada exitosamente",
      });
    },
    {
      body: resetPasswordSchema,
      detail: {
        summary: "Restablecer contraseña",
        description: "Actualiza la contraseña del usuario.",
      },
    }
  )

  .post(
    "/logout",
    async (ctx) => {
      ctx.cookie.session.remove();

      return ctx.status(StatusCodes.NO_CONTENT);
    },
    {
      cookie: t.Cookie({ session: t.Optional(t.String()) }),
      detail: {
        summary: "Cerrar sesión",
        description: "Cierra la sesión del usuario.",
      },
    }
  )

  .get(
    "/me",
    async (ctx) => {
      if (!ctx.session) {
        return ctx.status(StatusCodes.UNAUTHORIZED, {
          message: ReasonPhrases.UNAUTHORIZED,
        });
      }

      return ctx.status(StatusCodes.OK as 200, ctx.session);
    },
    {
      detail: {
        summary: "Obtener sesión actual",
        description: "Obtiene la sesión actual del usuario.",
      },
    }
  );
