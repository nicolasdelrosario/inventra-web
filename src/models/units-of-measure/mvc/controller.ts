import Elysia from "elysia";
import { ReasonPhrases, StatusCodes } from "http-status-codes";

import { errorHandler } from "@/app/api/[[...slugs]]/error-handler";
import { Permission } from "@/lib/rbac/permissions";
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
    tags: ["Unidades de medida"],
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
      requirePermission: Permission.READ_UNIT,
      detail: {
        summary: "Obtener unidades de medida",
        description:
          "Obtiene todas las unidades de medida de la empresa actual.",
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

      const category = await UnitsOfMeasureService.create(
        ctx.body,
        ctx.session.companyId
      );

      return ctx.status(StatusCodes.CREATED, category);
    },
    {
      requirePermission: Permission.CREATE_UNIT,
      body: createUnitOfMeasureSchema,
      detail: {
        summary: "Crear unidad de medida",
        description: "Crea una nueva unidad de medida para la empresa actual.",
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

      const category = await UnitsOfMeasureService.update(
        ctx.params.id,
        ctx.body,
        ctx.session.companyId
      );

      return ctx.status(StatusCodes.OK, category);
    },
    {
      requirePermission: Permission.UPDATE_UNIT,
      params: idParamsSchema,
      body: updateUnitOfMeasureSchema,
      detail: {
        summary: "Actualizar unidad de medida",
        description:
          "Actualiza una unidad de medida existente en la empresa actual.",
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

      await UnitsOfMeasureService.delete(ctx.params.id, ctx.session.companyId);

      return ctx.status(StatusCodes.OK);
    },
    {
      requirePermission: Permission.DELETE_UNIT,
      params: idParamsSchema,
      detail: {
        summary: "Eliminar unidad de medida",
        description:
          "Elimina una unidad de medida existente en la empresa actual.",
      },
    }
  );
