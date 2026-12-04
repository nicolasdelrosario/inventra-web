import Elysia from "elysia";
import { ReasonPhrases, StatusCodes } from "http-status-codes";

import { errorHandler } from "@/app/api/[[...slugs]]/error-handler";
import { Permission } from "@/lib/rbac/permissions";
import { bulkDeleteIdsSchema, idParamsSchema } from "@/lib/schemas";
import {
  createProductOptionSchema,
  updateProductOptionSchema,
} from "@/models/product-options/schemas";
import { authPlugin } from "@/server/plugins/auth";

import { ProductOptionsService } from "./service";

export const productOptionsController = new Elysia({
  prefix: "/product-options",
  detail: { tags: ["Opciones de producto"] },
})
  .onError(errorHandler)
  .use(authPlugin)

  .get(
    "/:id",
    async (ctx) => {
      if (!ctx.session?.companyId)
        return ctx.status(StatusCodes.UNAUTHORIZED, {
          message: ReasonPhrases.UNAUTHORIZED,
        });
      const data = await ProductOptionsService.getAllByProduct(
        ctx.params.id,
        ctx.session.companyId
      );
      return ctx.status(StatusCodes.OK as 200, data);
    },
    {
      requirePermission: Permission.READ_VARIANT,
      params: idParamsSchema,
      detail: {
        summary: "Listar opciones del producto",
        description:
          "Obtener todas las opciones con sus valores para un producto",
      },
    }
  )

  .post(
    "/:id",
    async (ctx) => {
      if (!ctx.session?.companyId)
        return ctx.status(StatusCodes.UNAUTHORIZED, {
          message: ReasonPhrases.UNAUTHORIZED,
        });

      const data = await ProductOptionsService.create(
        ctx.params.id,
        ctx.body,
        ctx.session.companyId
      );

      return ctx.status(StatusCodes.CREATED, data);
    },
    {
      requirePermission: Permission.CREATE_VARIANT,
      params: idParamsSchema,
      body: createProductOptionSchema,
      detail: {
        summary: "Crear opción de producto",
        description:
          "Crear una nueva opción de producto para un producto específico",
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

      const data = await ProductOptionsService.update(
        ctx.params.id,
        ctx.body,
        ctx.session.companyId
      );

      return ctx.status(StatusCodes.OK, data);
    },
    {
      requirePermission: Permission.UPDATE_VARIANT,
      params: idParamsSchema,
      body: updateProductOptionSchema,
      detail: {
        summary: "Actualizar opción de producto",
        description:
          "Actualizar una opción de producto existente para un producto específico",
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

      await ProductOptionsService.deleteMany(ctx.body.ids, ctx.session.companyId);
      return ctx.status(StatusCodes.NO_CONTENT);
    },
    {
      requirePermission: Permission.DELETE_VARIANT,
      body: bulkDeleteIdsSchema,
      detail: { summary: "Eliminar una selección de opciones de producto" },
    }
  )
  .delete(
    "/:id",
    async (ctx) => {
      if (!ctx.session?.companyId)
        return ctx.status(StatusCodes.UNAUTHORIZED, {
          message: ReasonPhrases.UNAUTHORIZED,
        });

      await ProductOptionsService.delete(ctx.params.id, ctx.session.companyId);

      return ctx.status(StatusCodes.NO_CONTENT);
    },
    {
      requirePermission: Permission.DELETE_VARIANT,
      params: idParamsSchema,
      detail: {
        summary: "Eliminar opción de producto",
        description:
          "Eliminar una opción de producto existente para un producto específico",
      },
    }
  );
