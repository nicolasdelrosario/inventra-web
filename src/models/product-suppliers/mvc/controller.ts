import Elysia from "elysia";
import { ReasonPhrases, StatusCodes } from "http-status-codes";

import { errorHandler } from "@/app/api/[[...slugs]]/error-handler";
import { Permission } from "@/lib/rbac/permissions";
import { hasPermission } from "@/lib/rbac/roles";
import { bulkDeleteIdsSchema, idParamsSchema } from "@/lib/schemas";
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

  .get(
    "/:id/options",
    async (ctx) => {
      if (!ctx.session?.companyId || !ctx.session.role)
        return ctx.status(StatusCodes.UNAUTHORIZED, { message: ReasonPhrases.UNAUTHORIZED });
      if (!hasPermission(ctx.session.role, Permission.READ_SUPPLIER))
        return ctx.status(StatusCodes.FORBIDDEN, { message: "No tienes permiso para consultar proveedores" });

      return ProductSuppliersService.getAvailableSuppliers(ctx.params.id, ctx.session.companyId);
    },
    {
      requirePermission: Permission.UPDATE_PRODUCT,
      params: idParamsSchema,
      detail: { summary: "Consultar proveedores disponibles para vincular al producto" },
    }
  )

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
      requirePermission: Permission.UPDATE_PRODUCT,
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
      requirePermission: Permission.UPDATE_PRODUCT,
      params: idParamsSchema,
      body: updateProductSupplierSchema,
      detail: {
        summary: "Actualizar proveedor del producto",
        description: "Actualiza un proveedor del producto especificado.",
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

      await ProductSuppliersService.deleteMany(ctx.body.ids, ctx.session.companyId);
      return ctx.status(StatusCodes.NO_CONTENT);
    },
    {
      requirePermission: Permission.UPDATE_PRODUCT,
      body: bulkDeleteIdsSchema,
      detail: { summary: "Desvincular una selección de proveedores de productos" },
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
      requirePermission: Permission.UPDATE_PRODUCT,
      params: idParamsSchema,
      detail: {
        summary: "Eliminar proveedor del producto",
        description: "Elimina un proveedor del producto especificado.",
      },
    }
  );
