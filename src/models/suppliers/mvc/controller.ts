import Elysia from "elysia";
import { ReasonPhrases, StatusCodes } from "http-status-codes";

import { errorHandler } from "@/app/api/[[...slugs]]/error-handler";
import { idParamsSchema } from "@/lib/schemas";
import { SuppliersService } from "@/models/suppliers/mvc/service";
import {
  createSupplierSchema,
  updateSupplierSchema,
} from "@/models/suppliers/schemas";
import { authPlugin } from "@/server/plugins/auth";

export const suppliersController = new Elysia({
  prefix: "/suppliers",
  detail: {
    tags: ["Suppliers"],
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

      const supplier = await SuppliersService.create(
        ctx.body,
        ctx.session.companyId
      );

      return ctx.status(StatusCodes.CREATED, supplier);
    },
    {
      body: createSupplierSchema,
      detail: { summary: "Crear proveedor" },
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
      params: idParamsSchema,
      body: updateSupplierSchema,
      detail: { summary: "Actualizar proveedor" },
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
      params: idParamsSchema,
      detail: { summary: "Eliminar proveedor" },
    }
  );
