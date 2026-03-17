import { Elysia, t } from "elysia";
import {
  loginSchema,
  registerSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} from "@/models/auth/schemas";
import { AuthService } from "./service";
import { jwtPlugin } from "@/server/plugins/jwt";

import { env } from "@/env.mjs";

export const authController = new Elysia({
  prefix: "/auth",
  detail: {
    tags: ["Auth"],
    description: "Autenticación de usuarios.",
  },
})
  .use(jwtPlugin)
  .post(
    "/crear-cuenta",
    async (ctx) => {
      const user = await AuthService.register(ctx.body);

      return ctx.status(201, {
        id: user.id,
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
      const { email, password } = ctx.body;
      const user = await AuthService.login(email, password);

      const token = await ctx.jwt.sign({
        id: user.id,
        email: user.email,
      });

      ctx.cookie.session.set({
        value: token,
        httpOnly: true,
        path: "/",
        sameSite: "lax",
        secure: env.COOKIE_SECURE,
        maxAge: 60 * 60 * 8,
      });

      return ctx.status(200, {
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
        },
      });
    },
    {
      body: loginSchema,
      detail: {
        summary: "Iniciar sesión",
        description: "Autentica al usuario.",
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
      const token = ctx.cookie.session.value;

      if (!token || typeof token !== "string") {
        return ctx.status(401, { message: "No autenticado" });
      }

      const payload = await ctx.jwt.verify(token);

      if (!payload) {
        return ctx.status(401, { message: "No autenticado" });
      }

      const user = await AuthService.getUserById(payload.id as string);

      if (!user) {
        return ctx.status(401, { message: "Usuario no encontrado" });
      }

      return user;
    },
    {
      cookie: t.Cookie({
        session: t.Optional(t.String()),
      }),
      detail: {
        summary: "Obtener usuario",
        description: "Devuelve la información del usuario autenticado.",
      },
    }
  );
