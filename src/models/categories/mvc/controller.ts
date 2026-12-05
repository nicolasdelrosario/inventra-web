import Elysia from "elysia";
import { ReasonPhrases, StatusCodes } from "http-status-codes";

import { errorHandler } from "@/app/api/[[...slugs]]/error-handler";
import { Permission } from "@/lib/rbac/permissions";
import { bulkDeleteIdsSchema, idParamsSchema } from "@/lib/schemas";
import { CategoriesService } from "@/models/categories/mvc/service";
import {
  createCategorySchema,
  updateCategorySchema,
} from "@/models/categories/schemas";
import { authPlugin } from "@/server/plugins/auth";

export const categoriesController = new Elysia({
  prefix: "/categories",
  detail: { tags: ["Categorías"], description: "Gestión de categorías." },
})
  .onError(errorHandler)
  .use(authPlugin)

  .get(
    "/",
    async (ctx) => {
      if (!ctx.session || !ctx.session.companyId)
        return ctx.status(401, {
          message: ReasonPhrases.UNAUTHORIZED,
        });

      const categories = await CategoriesService.get(ctx.session.companyId);

      return ctx.status(200, categories);
    },
    {
      requirePermission: Permission.READ_CATEGORY,
      detail: {
        summary: "Obtener categorías",
        description: "Obtiene todas las categorías de la empresa actual.",
      },
    }
  )

  .get(
    "/parents",
    async (ctx) => {
      if (!ctx.session?.companyId)
        return ctx.status(StatusCodes.UNAUTHORIZED, { message: ReasonPhrases.UNAUTHORIZED });

      return CategoriesService.getParentOptions(ctx.session.companyId, ctx.query.id);
    },
    {
      requirePermission: Permission.READ_CATEGORY,
      query: idParamsSchema.partial(),
      detail: { summary: "Obtener categorías elegibles como padre" },
    }
  )

  .post(
    "/",
    async (ctx) => {
      if (!ctx.session || !ctx.session.companyId)
        return ctx.status(StatusCodes.UNAUTHORIZED, {
          message: ReasonPhrases.UNAUTHORIZED,
        });

      const category = await CategoriesService.create(
        ctx.body,
        ctx.session.companyId
      );

      return ctx.status(StatusCodes.CREATED, category);
    },
    {
      requirePermission: Permission.CREATE_CATEGORY,
      body: createCategorySchema,
      detail: {
        summary: "Crear categoría",
        description: "Crea una nueva categoría en la empresa actual.",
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

      const category = await CategoriesService.update(
        ctx.params.id,
        ctx.body,
        ctx.session.companyId
      );

      return ctx.status(StatusCodes.OK, category);
    },
    {
      requirePermission: Permission.UPDATE_CATEGORY,
      params: idParamsSchema,
      body: updateCategorySchema,
      detail: {
        summary: "Actualizar categoría",
        description: "Actualiza una categoría existente en la empresa actual.",
      },
    }
  )

  .delete(
    "/bulk",
    async ({ session, body, status }) => {
      if (!session?.companyId)
        return status(StatusCodes.UNAUTHORIZED, { message: ReasonPhrases.UNAUTHORIZED });

      await CategoriesService.deleteMany(body.ids, session.companyId);
      return status(StatusCodes.NO_CONTENT);
    },
    {
      requirePermission: Permission.DELETE_CATEGORY,
      body: bulkDeleteIdsSchema,
      detail: { summary: "Eliminar una selección de categorías" },
    }
  )
  .delete(
    "/:id",
    async (ctx) => {
      if (!ctx.session || !ctx.session.companyId)
        return ctx.status(StatusCodes.UNAUTHORIZED, {
          message: ReasonPhrases.UNAUTHORIZED,
        });

      await CategoriesService.delete(ctx.params.id, ctx.session.companyId);

      return ctx.status(StatusCodes.NO_CONTENT);
    },
    {
      requirePermission: Permission.DELETE_CATEGORY,
      params: idParamsSchema,
      detail: {
        summary: "Eliminar categoría",
        description: "Elimina una categoría existente en la empresa actual.",
      },
    }
  );
