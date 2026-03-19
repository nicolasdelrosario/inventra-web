import { Elysia, t } from "elysia";

import { env } from "@/env.mjs";
import { AuthService } from "@/models/auth/mvc/service";
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from "@/models/auth/schemas";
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
  .use(authPlugin)

  .post(
    "/crear-cuenta",
    async (ctx) => {
      const user = await AuthService.register(ctx.body);

      if (!user) return ctx.status(400, { message: "Error al registrarse" });

      return ctx.status(201, {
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
    "/iniciar-sesion",
    async (ctx) => {
      const result = await AuthService.login(ctx.body);

      const token = await ctx.jwt.sign({
        userId: result.userId,
        email: result.email,
        name: result.name,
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
    "/cambiar-empresa",
    async (ctx) => {
      if (!ctx.session) return ctx.status(401, { message: "No autenticado" });

      const result = await AuthService.switchCompany(
        ctx.session.userId,
        ctx.body.companyId
      );

      const newToken = await ctx.jwt.sign({
        userId: result.userId,
        email: result.email,
        name: result.name,
        companyId: result.companyId,
        role: result.role,
      });

      ctx.cookie.session.set({ value: newToken, ...COOKIE_OPTIONS });

      return ctx.status(200, {
        companyId: result.companyId,
        role: result.role,
      });
    },
    {
      requireAuth: true,
      body: t.Object({ companyId: t.String({ format: "uuid" }) }),
      cookie: t.Cookie({ session: t.Optional(t.String()) }),
      detail: {
        summary: "Cambiar empresa activa",
        description: "Cambia la empresa activa del usuario autenticado.",
      },
    }
  )

  .get(
    "/mis-empresas",
    async (ctx) => {
      if (!ctx.session) return ctx.status(401, { message: "No autenticado" });

      const companies = await AuthService.getUserCompanies(ctx.session.userId);

      return ctx.status(200, companies);
    },
    {
      requireAuth: true,
      detail: {
        summary: "Listar mis empresas",
        description: "Lista las empresas a las que el usuario tiene acceso.",
      },
    }
  )

  .post(
    "/olvide-contrasena",
    async (ctx) => {
      await AuthService.forgotPassword(ctx.body.email);

      return ctx.status(200, {
        message: "Si el correo existe, se ha enviado un enlace de recuperación",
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
    "/restablecer-contrasena",
    async (ctx) => {
      await AuthService.resetPassword(ctx.body);

      return ctx.status(200, {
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
    "/cerrar-sesion",
    async (ctx) => {
      ctx.cookie.session.remove();

      return ctx.status(204);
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
        return ctx.status(401, { message: "No autenticado" });
      }

      return ctx.status(200, ctx.session);
    },
    {
      requireAuth: true,
      detail: {
        summary: "Obtener sesión actual",
        description: "Obtiene la sesión actual del usuario.",
      },
    }
  );
