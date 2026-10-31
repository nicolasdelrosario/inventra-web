import Elysia from "elysia";
import { ReasonPhrases, StatusCodes } from "http-status-codes";

import { errorHandler } from "@/app/api/[[...slugs]]/error-handler";
import { Permission } from "@/lib/rbac/permissions";
import { idParamsSchema } from "@/lib/schemas";
import { MembershipsService } from "@/models/memberships/mvc/service";
import {
  createMemberSchema,
  updateMemberSchema,
} from "@/models/memberships/schemas";
import { authPlugin } from "@/server/plugins/auth";

export const membershipsController = new Elysia({
  prefix: "/memberships",
  detail: {
    tags: ["Miembros"],
    description: "Gestión de miembros",
  },
})
  .onError(errorHandler)
  .use(authPlugin)

  .get(
    "/",
    async (ctx) => {
      if (!ctx.session || !ctx.session.companyId) {
        return ctx.status(StatusCodes.UNAUTHORIZED, {
          message: ReasonPhrases.UNAUTHORIZED,
        });
      }

      const memberships = await MembershipsService.get(ctx.session.companyId);

      return ctx.status(StatusCodes.OK as 200, memberships);
    },
    {
      requirePermission: Permission.READ_USER,
      detail: {
        summary: "Obtener miembros",
        description: "Obtiene todos los miembros de la empresa.",
      },
    }
  )

  .post(
    "/",
    async (ctx) => {
      if (!ctx.session || !ctx.session.companyId) {
        return ctx.status(StatusCodes.UNAUTHORIZED, {
          message: ReasonPhrases.UNAUTHORIZED,
        });
      }

      const membership = await MembershipsService.create(
        ctx.body,
        ctx.session.companyId,
        ctx.session
      );

      return ctx.status(StatusCodes.CREATED, membership);
    },
    {
      body: createMemberSchema,
      requirePermission: Permission.CREATE_USER,
      detail: {
        summary: "Crear miembro",
        description: "Crea un nuevo miembro en la empresa.",
      },
    }
  )

  .patch(
    "/:id",
    async (ctx) => {
      if (!ctx.session || !ctx.session.companyId) {
        return ctx.status(StatusCodes.UNAUTHORIZED, {
          message: ReasonPhrases.UNAUTHORIZED,
        });
      }

      const membership = await MembershipsService.update(
        ctx.session.companyId,
        ctx.params.id,
        ctx.body,
        ctx.session
      );

      return ctx.status(StatusCodes.OK as 200, membership);
    },
    {
      params: idParamsSchema,
      body: updateMemberSchema,
      requirePermission: Permission.UPDATE_USER,
      detail: {
        summary: "Actualizar miembro",
        description: "Actualiza un miembro de la empresa.",
      },
    }
  )

  .delete(
    "/:id",
    async (ctx) => {
      if (!ctx.session || !ctx.session.companyId) {
        return ctx.status(StatusCodes.UNAUTHORIZED, {
          message: ReasonPhrases.UNAUTHORIZED,
        });
      }

      await MembershipsService.delete(
        ctx.session.companyId,
        ctx.params.id,
        ctx.session
      );

      return ctx.status(StatusCodes.OK as 200);
    },
    {
      params: idParamsSchema,
      requirePermission: Permission.DELETE_USER,
      detail: {
        summary: "Eliminar miembro",
        description: "Elimina un miembro de la empresa.",
      },
    }
  );
