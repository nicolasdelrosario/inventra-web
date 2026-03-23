import { Elysia, t } from "elysia";

import { Permission } from "@/lib/rbac/permissions";
import { UserService } from "@/models/users/mvc/service";
import { authPlugin } from "@/server/plugins/auth";

import { createUserSchema, updateUserSchema } from "../schemas";

export const usersController = new Elysia({
  prefix: "/users",
  detail: { tags: ["Users"], description: "Gestión de usuarios." },
})
  .use(authPlugin)

  .get(
    "/:userId",
    async (ctx) => {
      const user = await UserService.getById(ctx.params.userId);
      return ctx.status(200, user);
    },
    {
      params: t.Object({ userId: t.String({ format: "uuid" }) }),
      requirePermission: Permission.READ_USER,
      detail: { summary: "Ver usuario" },
    }
  )

  .post(
    "/",
    async (ctx) => {
      if (!ctx.session?.companyId)
        return ctx.status(400, { message: "No tienes una empresa activa" });

      const user = await UserService.create(ctx.body, ctx.session.companyId);
      return ctx.status(201, user);
    },
    {
      body: createUserSchema,
      requirePermission: Permission.CREATE_USER,
      detail: { summary: "Crear usuario" },
    }
  )

  .patch(
    "/:userId",
    async (ctx) => {
      const user = await UserService.update(ctx.params.userId, ctx.body);
      return ctx.status(200, user);
    },
    {
      body: updateUserSchema,
      params: t.Object({ userId: t.String({ format: "uuid" }) }),
      requirePermission: Permission.UPDATE_USER,
      detail: { summary: "Actualizar usuario" },
    }
  )

  .delete(
    "/:userId",
    async (ctx) => {
      if (ctx.params.userId === ctx.session?.userId) {
        return ctx.status(400, { message: "No puedes eliminarte a ti mismo" });
      }
      await UserService.delete(ctx.params.userId);
      return ctx.status(204);
    },
    {
      params: t.Object({ userId: t.String({ format: "uuid" }) }),
      requirePermission: Permission.DELETE_USER,
      detail: { summary: "Eliminar usuario" },
    }
  );
