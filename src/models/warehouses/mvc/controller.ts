import Elysia from "elysia";
import { ReasonPhrases, StatusCodes } from "http-status-codes";

import { errorHandler } from "@/app/api/[[...slugs]]/error-handler";
import { Permission } from "@/lib/rbac/permissions";
import { bulkDeleteIdsSchema, idParamsSchema } from "@/lib/schemas";
import { WarehousesService } from "@/models/warehouses/mvc/service";
import {
  createWarehouseSchema,
  updateWarehouseSchema,
} from "@/models/warehouses/schemas";
import { authPlugin } from "@/server/plugins/auth";

export const warehousesController = new Elysia({
  prefix: "/warehouses",
  detail: { tags: ["Almacenes"], description: "Gestión de almacenes." },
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

      const warehouses = await WarehousesService.get(ctx.session.companyId);

      return ctx.status(StatusCodes.OK as 200, warehouses);
    },
    {
      requirePermission: Permission.READ_WAREHOUSE,
      detail: {
        summary: "Obtener almacenes",
        description: "Obtiene todos los almacenes de la empresa actual.",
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

      const warehouse = await WarehousesService.create(
        ctx.body,
        ctx.session.companyId
      );

      return ctx.status(StatusCodes.CREATED, warehouse);
    },
    {
      requirePermission: Permission.CREATE_WAREHOUSE,
      body: createWarehouseSchema,
      detail: {
        summary: "Crear almacén",
        description: "Crea un nuevo almacén en la empresa actual.",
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

      const warehouse = await WarehousesService.update(
        ctx.params.id,
        ctx.body,
        ctx.session.companyId
      );

      return ctx.status(StatusCodes.OK, warehouse);
    },
    {
      requirePermission: Permission.UPDATE_WAREHOUSE,
      params: idParamsSchema,
      body: updateWarehouseSchema,
      detail: {
        summary: "Actualizar almacén",
        description: "Actualiza un almacén existente en la empresa actual.",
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

      await WarehousesService.deleteMany(ctx.body.ids, ctx.session.companyId);
      return ctx.status(StatusCodes.NO_CONTENT);
    },
    {
      requirePermission: Permission.DELETE_WAREHOUSE,
      body: bulkDeleteIdsSchema,
      detail: { summary: "Eliminar una selección de almacenes" },
    }
  )
  .delete(
    "/:id",
    async (ctx) => {
      if (!ctx.session || !ctx.session.companyId)
        return ctx.status(StatusCodes.UNAUTHORIZED, {
          message: ReasonPhrases.UNAUTHORIZED,
        });

      await WarehousesService.delete(ctx.params.id, ctx.session.companyId);

      return ctx.status(StatusCodes.NO_CONTENT);
    },
    {
      requirePermission: Permission.DELETE_WAREHOUSE,
      params: idParamsSchema,
      detail: {
        summary: "Eliminar almacén",
        description: "Elimina un almacén existente en la empresa actual.",
      },
    }
  );
