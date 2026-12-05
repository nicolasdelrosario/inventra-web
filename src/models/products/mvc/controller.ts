import Elysia from "elysia";
import { ReasonPhrases, StatusCodes } from "http-status-codes";

import { errorHandler } from "@/app/api/[[...slugs]]/error-handler";
import { Permission } from "@/lib/rbac/permissions";
import { hasPermission } from "@/lib/rbac/roles";
import { bulkDeleteIdsSchema, idParamsSchema } from "@/lib/schemas";
import { ProductsService } from "@/models/products/mvc/service";
import {
  createProductSchema,
  productOptionsQuerySchema,
  updateProductSchema,
} from "@/models/products/schemas";
import { authPlugin } from "@/server/plugins/auth";

export const productsController = new Elysia({
  prefix: "/products",
  detail: { tags: ["Productos"], description: "Gestión de productos." },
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

      const products = await ProductsService.get(ctx.session.companyId);

      return ctx.status(StatusCodes.OK as 200, products);
    },
    {
      requirePermission: Permission.READ_PRODUCT,
      detail: {
        summary: "Obtener productos",
        description: "Obtiene todos los productos de la empresa actual.",
      },
    }
  )

  .get(
    "/options",
    async (ctx) => {
      if (!ctx.session?.companyId)
        return ctx.status(StatusCodes.UNAUTHORIZED, {
          message: ReasonPhrases.UNAUTHORIZED,
        });

      const { role } = ctx.session;
      if (
        (ctx.query.warehouseId && (!role || !hasPermission(role, Permission.READ_STOCK))) ||
        (ctx.query.matchVariantSku && (!role || !hasPermission(role, Permission.READ_VARIANT)))
      ) {
        return ctx.status(StatusCodes.FORBIDDEN, { message: ReasonPhrases.FORBIDDEN });
      }
      return ProductsService.getOptions(ctx.session.companyId, ctx.query);
    },
    {
      requirePermission: Permission.READ_PRODUCT,
      query: productOptionsQuerySchema,
      detail: { summary: "Buscar productos para seleccionar partidas" },
    }
  )

  .post(
    "/",
    async (ctx) => {
      if (!ctx.session || !ctx.session.companyId)
        return ctx.status(StatusCodes.UNAUTHORIZED, {
          message: ReasonPhrases.UNAUTHORIZED,
        });

      if (
        !ctx.body.hasVariants &&
        (!ctx.session.role || !hasPermission(ctx.session.role, Permission.CREATE_VARIANT))
      ) {
        return ctx.status(StatusCodes.FORBIDDEN, {
          message: "No tienes permiso para crear la variante estándar del producto",
        });
      }

      const product = await ProductsService.create(
        ctx.body,
        ctx.session.companyId,
        ctx.session.userId
      );

      return ctx.status(StatusCodes.CREATED, product);
    },
    {
      requirePermission: Permission.CREATE_PRODUCT,
      body: createProductSchema,
      detail: {
        summary: "Crear producto",
        description: "Crea un nuevo producto en la empresa actual.",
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

      const product = await ProductsService.update(
        ctx.params.id,
        ctx.body,
        ctx.session.companyId,
        ctx.session.userId
      );

      return ctx.status(StatusCodes.OK, product);
    },
    {
      requirePermission: Permission.UPDATE_PRODUCT,
      params: idParamsSchema,
      body: updateProductSchema,
      detail: {
        summary: "Actualizar producto",
        description: "Actualiza un producto existente en la empresa actual.",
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

      await ProductsService.deleteMany(ctx.body.ids, ctx.session.companyId, ctx.session.userId);
      return ctx.status(StatusCodes.NO_CONTENT);
    },
    {
      requirePermission: Permission.DELETE_PRODUCT,
      body: bulkDeleteIdsSchema,
      detail: { summary: "Eliminar una selección de productos" },
    }
  )
  .delete(
    "/:id",
    async (ctx) => {
      if (!ctx.session || !ctx.session.companyId)
        return ctx.status(StatusCodes.UNAUTHORIZED, {
          message: ReasonPhrases.UNAUTHORIZED,
        });

      await ProductsService.delete(ctx.params.id, ctx.session.companyId, ctx.session.userId);

      return ctx.status(StatusCodes.NO_CONTENT);
    },
    {
      requirePermission: Permission.DELETE_PRODUCT,
      params: idParamsSchema,
      detail: {
        summary: "Eliminar producto",
        description: "Elimina un producto existente en la empresa actual.",
      },
    }
  );
