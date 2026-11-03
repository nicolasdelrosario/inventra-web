import { Elysia, t } from "elysia";
import { ReasonPhrases, StatusCodes } from "http-status-codes";
import { after } from "next/server";

import { errorHandler } from "@/app/api/[[...slugs]]/error-handler";
import { env } from "@/env.mjs";
import { AuthService } from "@/models/auth/mvc/service";
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from "@/models/auth/schemas";
import { trustedClientIp } from "@/models/auth/trusted-client-ip";
import { authPlugin } from "@/server/plugins/auth";

const COOKIE_OPTIONS = {
  httpOnly: true,
  path: "/",
  sameSite: "lax" as const,
  secure: env.COOKIE_SECURE,
  maxAge: 60 * 60 * 8,
};

export const authController = new Elysia({
  prefix: "/auth",
  detail: { tags: ["Auth"], description: "Autenticación de usuarios." },
})
  .onError(errorHandler)
  .use(authPlugin)

  .post(
    "/create-account",
    async (ctx) => {
      const user = await AuthService.register(ctx.body);

      if (!user)
        return ctx.status(StatusCodes.BAD_REQUEST, {
          message: ReasonPhrases.BAD_REQUEST,
        });

      return ctx.status(StatusCodes.CREATED, {
        userId: user.userId,
        email: user.email,
        name: user.name,
      });
    },
    {
      body: registerSchema,
      detail: {
        summary: "Crear cuenta",
        description: "Registra un nuevo usuario en el sistema.",
      },
    }
  )

  .post(
    "/login",
    async (ctx) => {
      const result = await AuthService.login(ctx.body);

      const token = await ctx.jwt.sign({
        userId: result.userId,
        email: result.email,
        name: result.name,
        sessionVersion: result.sessionVersion,
        companyId: result.companyId,
        role: result.role,
      });

      ctx.cookie.session.set({ value: token, ...COOKIE_OPTIONS });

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

      ctx.cookie.session.set({ value: newToken, ...COOKIE_OPTIONS });

      return ctx.status(StatusCodes.OK, {
        companyId: result.companyId,
        role: result.role,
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
