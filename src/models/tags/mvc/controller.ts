import Elysia from "elysia";
import { ReasonPhrases, StatusCodes } from "http-status-codes";

import { errorHandler } from "@/app/api/[[...slugs]]/error-handler";
import { idParamsSchema } from "@/lib/schemas";
import { TagsService } from "@/models/tags/mvc/service";
import { createTagSchema, updateTagSchema } from "@/models/tags/schemas";
import { authPlugin } from "@/server/plugins/auth";

export const tagsController = new Elysia({
  prefix: "/tags",
  detail: {
    tags: ["Etiquetas"],
    description: "Gestión de las etiquetas",
  },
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

      const tags = await TagsService.get(ctx.session.companyId);

      return ctx.status(StatusCodes.OK as 200, tags);
    },
    {
      detail: {
        summary: "Obtener tags",
        description: "Obtiene todas las etiquetas de la empresa actual.",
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

      const tag = await TagsService.create(ctx.body, ctx.session.companyId);

      return ctx.status(StatusCodes.CREATED, tag);
    },
    {
      body: createTagSchema,
      detail: {
        summary: "Crear etiqueta",
        description: "Crea una nueva etiqueta para la empresa actual.",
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

      const tag = await TagsService.update(
        ctx.params.id,
        ctx.body,
        ctx.session.companyId
      );

      return ctx.status(StatusCodes.OK, tag);
    },
    {
      params: idParamsSchema,
      body: updateTagSchema,
      detail: {
        summary: "Actualizar etiqueta",
        description: "Actualiza una etiqueta existente en la empresa actual.",
      },
    }
  )

  .delete(
    "/:id",
    async (ctx) => {
      if (!ctx.session || !ctx.session.companyId)
        return ctx.status(StatusCodes.UNAUTHORIZED, {
          message: ReasonPhrases.UNAUTHORIZED,
        });

      await TagsService.delete(ctx.params.id, ctx.session.companyId);

      return ctx.status(StatusCodes.OK);
    },
    {
      params: idParamsSchema,
      detail: {
        summary: "Eliminar etiqueta",
        description: "Elimina una etiqueta existente en la empresa actual.",
      },
    }
  );
