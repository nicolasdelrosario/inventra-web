import Elysia from "elysia";
import { ReasonPhrases, StatusCodes } from "http-status-codes";

import { errorHandler } from "@/app/api/[[...slugs]]/error-handler";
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
        ctx.session.companyId
      );

      return ctx.status(StatusCodes.CREATED, membership);
    },
    {
      body: createMemberSchema,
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
        ctx.body
      );

      return ctx.status(StatusCodes.OK as 200, membership);
    },
    {
      params: idParamsSchema,
      body: updateMemberSchema,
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

      await MembershipsService.delete(ctx.session.companyId, ctx.params.id);

      return ctx.status(StatusCodes.OK as 200);
    },
    {
      params: idParamsSchema,
      detail: {
        summary: "Eliminar miembro",
        description: "Elimina un miembro de la empresa.",
      },
    }
  );
