import Elysia from "elysia";
import { ReasonPhrases, StatusCodes } from "http-status-codes";

import { errorHandler } from "@/app/api/[[...slugs]]/error-handler";
import { idParamsSchema } from "@/lib/schemas";
import { ProductSuppliersService } from "@/models/product-suppliers/mvc/service";
import {
  createProductSupplierSchema,
  updateProductSupplierSchema,
} from "@/models/product-suppliers/schemas";
import { authPlugin } from "@/server/plugins/auth";

export const productSuppliersController = new Elysia({
  prefix: "/product-suppliers",
  detail: { tags: ["Proveedores de productos"] },
})
  .onError(errorHandler)
  .use(authPlugin)

  .post(
    "/:id",
    async (ctx) => {
      if (!ctx.session?.companyId)
        return ctx.status(StatusCodes.UNAUTHORIZED, {
          message: ReasonPhrases.UNAUTHORIZED,
        });

      const created = await ProductSuppliersService.create(
        ctx.params.id,
        ctx.body,
        ctx.session.companyId
      );

      return ctx.status(StatusCodes.CREATED, created);
    },
    {
      params: idParamsSchema,
      body: createProductSupplierSchema,
      detail: {
        summary: "Agregar proveedor al producto",
        description: "Agrega un nuevo proveedor al producto especificado.",
      },
    }
  )

  .patch(
    "/:id",
    async (ctx) => {
      if (!ctx.session?.companyId)
        return ctx.status(StatusCodes.UNAUTHORIZED, {
          message: ReasonPhrases.UNAUTHORIZED,
        });

      const updated = await ProductSuppliersService.update(
        ctx.params.id,
        ctx.body,
        ctx.session.companyId
      );

      return ctx.status(StatusCodes.OK, updated);
    },
    {
      params: idParamsSchema,
      body: updateProductSupplierSchema,
      detail: {
        summary: "Actualizar proveedor del producto",
        description: "Actualiza un proveedor del producto especificado.",
      },
    }
  )

  .delete(
    "/:id",
    async (ctx) => {
      if (!ctx.session?.companyId)
        return ctx.status(StatusCodes.UNAUTHORIZED, {
          message: ReasonPhrases.UNAUTHORIZED,
        });

      await ProductSuppliersService.delete(
        ctx.params.id,
        ctx.session.companyId
      );

      return ctx.status(StatusCodes.NO_CONTENT);
    },
    {
      params: idParamsSchema,
      detail: {
        summary: "Eliminar proveedor del producto",
        description: "Elimina un proveedor del producto especificado.",
      },
    }
  );
