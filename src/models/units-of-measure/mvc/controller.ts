import Elysia from "elysia";
import { ReasonPhrases, StatusCodes } from "http-status-codes";

import { errorHandler } from "@/app/api/[[...slugs]]/error-handler";
import { idParamsSchema } from "@/lib/schemas";
import { UnitsOfMeasureService } from "@/models/units-of-measure/mvc/service";
import {
  createUnitOfMeasureSchema,
  updateUnitOfMeasureSchema,
} from "@/models/units-of-measure/schemas";
import { authPlugin } from "@/server/plugins/auth";

export const unitsOfMeasureController = new Elysia({
  prefix: "/units-of-measure",
  detail: {
    tags: ["Units of Measure"],
    description: "Gestión de las unidades de medida",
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

      const unitsOfMeasure = await UnitsOfMeasureService.get(
        ctx.session.companyId
      );

      return ctx.status(StatusCodes.OK as 200, unitsOfMeasure);
    },
    {
      detail: { summary: "Obtener unidades de medida" },
    }
  )

  .post(
    "/",
    async (ctx) => {
      if (!ctx.session || !ctx.session.companyId)
        return ctx.status(StatusCodes.UNAUTHORIZED, {
          message: ReasonPhrases.UNAUTHORIZED,
        });

      const category = await UnitsOfMeasureService.create(
        ctx.body,
        ctx.session.companyId
      );

      return ctx.status(StatusCodes.CREATED, category);
    },
    {
      body: createUnitOfMeasureSchema,
      detail: { summary: "Crear unidad de medida" },
    }
  )

  .patch(
    "/:id",
    async (ctx) => {
      if (!ctx.session || !ctx.session.companyId)
        return ctx.status(StatusCodes.UNAUTHORIZED, {
          message: ReasonPhrases.UNAUTHORIZED,
        });

      const category = await UnitsOfMeasureService.update(
        ctx.params.id,
        ctx.body,
        ctx.session.companyId
      );

      return ctx.status(StatusCodes.OK, category);
    },
    {
      params: idParamsSchema,
      body: updateUnitOfMeasureSchema,
      detail: { summary: "Actualizar unidad de medida" },
    }
  )

  .delete(
    "/:id",
    async (ctx) => {
      if (!ctx.session || !ctx.session.companyId)
        return ctx.status(StatusCodes.UNAUTHORIZED, {
          message: ReasonPhrases.UNAUTHORIZED,
        });

      await UnitsOfMeasureService.delete(ctx.params.id, ctx.session.companyId);

      return ctx.status(StatusCodes.OK);
    },
    {
      params: idParamsSchema,
      detail: { summary: "Eliminar unidad de medida" },
    }
  );
