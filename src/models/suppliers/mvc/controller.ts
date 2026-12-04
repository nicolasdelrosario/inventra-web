import Elysia from "elysia";
import { ReasonPhrases, StatusCodes } from "http-status-codes";

import { errorHandler } from "@/app/api/[[...slugs]]/error-handler";
import { Permission } from "@/lib/rbac/permissions";
import { bulkDeleteIdsSchema, idParamsSchema } from "@/lib/schemas";
import { SuppliersService } from "@/models/suppliers/mvc/service";
import {
  createSupplierSchema,
  updateSupplierSchema,
} from "@/models/suppliers/schemas";
import { authPlugin } from "@/server/plugins/auth";

export const suppliersController = new Elysia({
  prefix: "/suppliers",
  detail: {
    tags: ["Proveedores"],
    description: "Gestión de los proveedores",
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

      const suppliers = await SuppliersService.get(ctx.session.companyId);

      return ctx.status(StatusCodes.OK as 200, suppliers);
    },
    {
      requirePermission: Permission.READ_SUPPLIER,
      detail: {
        summary: "Obtener proveedores",
        description: "Obtiene los proveedores activos de la empresa actual.",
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

      const supplier = await SuppliersService.create(
        ctx.body,
        ctx.session.companyId
      );

      return ctx.status(StatusCodes.CREATED, supplier);
    },
    {
      requirePermission: Permission.CREATE_SUPPLIER,
      body: createSupplierSchema,
      detail: {
        summary: "Crear proveedor",
        description: "Crea un nuevo proveedor en la empresa actual.",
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

      const supplier = await SuppliersService.update(
        ctx.params.id,
        ctx.body,
        ctx.session.companyId
      );

      return ctx.status(StatusCodes.OK, supplier);
    },
    {
      requirePermission: Permission.UPDATE_SUPPLIER,
      params: idParamsSchema,
      body: updateSupplierSchema,
      detail: {
        summary: "Actualizar proveedor",
        description: "Actualiza un proveedor existente en la empresa actual.",
      },
    }
  )

  .delete(
    "/bulk",
    async (ctx) => {
      if (!ctx.session?.companyId)
        return ctx.status(StatusCodes.UNAUTHORIZED, { message: ReasonPhrases.UNAUTHORIZED });

      await SuppliersService.deleteMany(ctx.body.ids, ctx.session.companyId);
      return ctx.status(StatusCodes.NO_CONTENT);
    },
    {
      requirePermission: Permission.DELETE_SUPPLIER,
      body: bulkDeleteIdsSchema,
      detail: { summary: "Eliminar una selección de proveedores" },
    }
  )

  .delete(
    "/:id",
    async (ctx) => {
      if (!ctx.session || !ctx.session.companyId)
        return ctx.status(StatusCodes.UNAUTHORIZED, {
          message: ReasonPhrases.UNAUTHORIZED,
        });

      await SuppliersService.delete(ctx.params.id, ctx.session.companyId);

      return ctx.status(StatusCodes.OK);
    },
    {
      requirePermission: Permission.DELETE_SUPPLIER,
      params: idParamsSchema,
      detail: {
        summary: "Eliminar proveedor",
        description: "Elimina un proveedor existente en la empresa actual.",
      },
    }
  );
