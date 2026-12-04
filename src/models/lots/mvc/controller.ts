import Elysia from "elysia";
import { ReasonPhrases, StatusCodes } from "http-status-codes";

import { errorHandler } from "@/app/api/[[...slugs]]/error-handler";
import { Permission } from "@/lib/rbac/permissions";
import { bulkDeleteIdsSchema, idParamsSchema } from "@/lib/schemas";
import { LotsService } from "@/models/lots/mvc/service";
import { createLotSchema, updateLotSchema } from "@/models/lots/schemas";
import { authPlugin } from "@/server/plugins/auth";

export const lotsController = new Elysia({
  prefix: "/lots",
  detail: { tags: ["Lotes"], description: "Gestión de lotes de productos." },
})
  .onError(errorHandler)
  .use(authPlugin)

  .get(
    "/",
    async (ctx) => {
      if (!ctx.session || !ctx.session.companyId)
        return ctx.status(StatusCodes.UNAUTHORIZED, {
          message: ReasonPhrases.UNAUTHORIZED,
        });

      const lots = await LotsService.get(ctx.session.companyId);

      return ctx.status(StatusCodes.OK as 200, lots);
    },
    {
      requirePermission: Permission.READ_BATCH,
      detail: {
        summary: "Obtener lotes",
        description: "Obtiene todos los lotes de la empresa actual.",
      },
    }
  )

  .post(
    "/",
    async (ctx) => {
      if (!ctx.session || !ctx.session.companyId)
        return ctx.status(StatusCodes.UNAUTHORIZED, {
          message: ReasonPhrases.UNAUTHORIZED,
        });

      const lot = await LotsService.create(ctx.body, ctx.session.companyId);

      return ctx.status(StatusCodes.CREATED, lot);
    },
    {
      requirePermission: Permission.CREATE_BATCH,
      body: createLotSchema,
      detail: {
        summary: "Crear lote",
        description: "Crea un nuevo lote en la empresa actual.",
      },
    }
  )

  .patch(
    "/:id",
    async (ctx) => {
      if (!ctx.session || !ctx.session.companyId)
        return ctx.status(StatusCodes.UNAUTHORIZED, {
          message: ReasonPhrases.UNAUTHORIZED,
        });

      const lot = await LotsService.update(
        ctx.params.id,
        ctx.body,
        ctx.session.companyId
      );

      return ctx.status(StatusCodes.OK, lot);
    },
    {
      requirePermission: Permission.UPDATE_BATCH,
      body: updateLotSchema,
      params: idParamsSchema,
      detail: {
        summary: "Actualizar lote",
        description: "Actualiza un lote existente en la empresa actual.",
      },
    }
  )

  .delete(
    "/bulk",
    async (ctx) => {
      if (!ctx.session?.companyId)
        return ctx.status(StatusCodes.UNAUTHORIZED, {
          message: ReasonPhrases.UNAUTHORIZED,
        });

      await LotsService.deleteMany(ctx.body.ids, ctx.session.companyId);
      return ctx.status(StatusCodes.NO_CONTENT);
    },
    {
      requirePermission: Permission.DELETE_BATCH,
      body: bulkDeleteIdsSchema,
      detail: { summary: "Eliminar una selección de lotes" },
    }
  )
  .delete(
    "/:id",
    async (ctx) => {
      if (!ctx.session || !ctx.session.companyId)
        return ctx.status(StatusCodes.UNAUTHORIZED, {
          message: ReasonPhrases.UNAUTHORIZED,
        });

      await LotsService.delete(ctx.params.id, ctx.session.companyId);

      return ctx.status(StatusCodes.NO_CONTENT);
    },
    {
      requirePermission: Permission.DELETE_BATCH,
      params: idParamsSchema,
      detail: {
        summary: "Eliminar lote",
        description: "Elimina un lote existente en la empresa actual.",
      },
    }
  );
