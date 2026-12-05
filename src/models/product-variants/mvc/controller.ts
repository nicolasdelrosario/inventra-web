import Elysia from "elysia";
import { ReasonPhrases, StatusCodes } from "http-status-codes";

import { errorHandler } from "@/app/api/[[...slugs]]/error-handler";
import { Permission } from "@/lib/rbac/permissions";
import { hasPermission } from "@/lib/rbac/roles";
import { bulkDeleteIdsSchema, idParamsSchema } from "@/lib/schemas";
import { ProductVariantsService } from "@/models/product-variants/mvc/service";
import {
  bulkCreateProductVariantsSchema,
  createProductVariantSchema,
  updateProductVariantSchema,
  variantOptionsQuerySchema,
} from "@/models/product-variants/schemas";
import { authPlugin } from "@/server/plugins/auth";

export const productVariantsController = new Elysia({
  prefix: "/product-variants",
  detail: { tags: ["Variantes de productos"] },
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

      if (ctx.query.warehouseId && (!ctx.session.role || !hasPermission(ctx.session.role, Permission.READ_STOCK))) {
        return ctx.status(StatusCodes.FORBIDDEN, { message: ReasonPhrases.FORBIDDEN });
      }
      const data = await ProductVariantsService.getOptionsByProduct(
        ctx.params.id,
        ctx.session.companyId,
        ctx.query
      );

      return ctx.status(StatusCodes.OK as 200, data);
    },
    {
      requirePermission: Permission.READ_VARIANT,
      params: idParamsSchema,
      query: variantOptionsQuerySchema,
      detail: {
        summary: "Listar variantes del producto",
        description:
          "Listar todas las variantes de producto para un producto específico",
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

      const created = await ProductVariantsService.create(
        ctx.params.id,
        ctx.body,
        ctx.session.companyId
      );

      return ctx.status(StatusCodes.CREATED, created);
    },
    {
      requirePermission: Permission.CREATE_VARIANT,
      params: idParamsSchema,
      body: createProductVariantSchema,
      detail: {
        summary: "Crear variante del producto",
        description:
          "Crear una nueva variante de producto para un producto específico",
      },
    }
  )

  .get(
    "/:id/generate",
    async (ctx) => {
      if (!ctx.session?.companyId)
        return ctx.status(StatusCodes.UNAUTHORIZED, { message: ReasonPhrases.UNAUTHORIZED });

      const preview = await ProductVariantsService.getGenerationPreview(ctx.params.id, ctx.session.companyId);
      ctx.set.headers["cache-control"] = "private, no-store";
      return ctx.status(200, preview);
    },
    {
      requirePermission: Permission.CREATE_VARIANT,
      params: idParamsSchema,
      detail: { summary: "Consultar las combinaciones pendientes de un producto" },
    }
  )

  .post(
    "/:id/generate",
    async (ctx) => {
      if (!ctx.session?.companyId)
        return ctx.status(StatusCodes.UNAUTHORIZED, {
          message: ReasonPhrases.UNAUTHORIZED,
        });

      const created = await ProductVariantsService.bulkCreate(
        ctx.params.id,
        ctx.body,
        ctx.session.companyId
      );

      return ctx.status(StatusCodes.CREATED, created);
    },
    {
      requirePermission: Permission.CREATE_VARIANT,
      params: idParamsSchema,
      body: bulkCreateProductVariantsSchema,
      detail: {
        summary: "Generar variantes en bulk",
        description:
          "Generar varias variantes de producto para un producto específico",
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

      const updated = await ProductVariantsService.update(
        ctx.params.id,
        ctx.body,
        ctx.session.companyId
      );

      return ctx.status(StatusCodes.OK, updated);
    },
    {
      requirePermission: Permission.UPDATE_VARIANT,
      params: idParamsSchema,
      body: updateProductVariantSchema,
      detail: {
        summary: "Actualizar variante del producto",
        description:
          "Actualizar una variante de producto existente para un producto específico",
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

      await ProductVariantsService.deleteMany(ctx.body.ids, ctx.session.companyId);
      return ctx.status(StatusCodes.NO_CONTENT);
    },
    {
      requirePermission: Permission.DELETE_VARIANT,
      body: bulkDeleteIdsSchema,
      detail: { summary: "Eliminar una selección de variantes" },
    }
  )
  .delete(
    "/:id",
    async (ctx) => {
      if (!ctx.session?.companyId)
        return ctx.status(StatusCodes.UNAUTHORIZED, {
          message: ReasonPhrases.UNAUTHORIZED,
        });

      await ProductVariantsService.delete(ctx.params.id, ctx.session.companyId);

      return ctx.status(StatusCodes.NO_CONTENT);
    },
    {
      requirePermission: Permission.DELETE_VARIANT,
      params: idParamsSchema,
      detail: {
        summary: "Eliminar variante del producto",
        description:
          "Eliminar una variante de producto existente para un producto específico",
      },
    }
  );
