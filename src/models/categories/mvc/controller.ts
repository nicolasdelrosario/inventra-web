import Elysia from "elysia";
import { ReasonPhrases, StatusCodes } from "http-status-codes";

import { errorHandler } from "@/app/api/[[...slugs]]/error-handler";
import { idParamsSchema } from "@/lib/schemas";
import { CategoriesService } from "@/models/categories/mvc/service";
import {
  createCategorySchema,
  updateCategorySchema,
} from "@/models/categories/schemas";
import { authPlugin } from "@/server/plugins/auth";

export const categoriesController = new Elysia({
  prefix: "/categories",
  detail: { tags: ["Categories"], description: "Gestión de categorías." },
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

      const categories = await CategoriesService.get(ctx.session.companyId);

      return ctx.status(StatusCodes.OK as 200, categories);
    },
    {
      detail: { summary: "Obtener categorías" },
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
      body: createCategorySchema,
      detail: { summary: "Crear categoría" },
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
      params: idParamsSchema,
      body: updateCategorySchema,
      detail: { summary: "Actualizar categoría" },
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
      params: idParamsSchema,
      detail: { summary: "Eliminar categoría" },
    }
  );
