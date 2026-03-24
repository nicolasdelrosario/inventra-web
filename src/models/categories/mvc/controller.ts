import Elysia from "elysia";
import z from "zod";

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
  .use(authPlugin)

  .get("/", async (ctx) => {
    if (!ctx.session || !ctx.session.companyId)
      return ctx.status(401, { message: "No autenticado" });

    const categories = await CategoriesService.get(ctx.session.companyId);

    return ctx.status(200, categories);
  })

  .post(
    "/",
    async (ctx) => {
      if (!ctx.session || !ctx.session.companyId)
        return ctx.status(401, { message: "No autenticado" });

      const category = await CategoriesService.create(
        ctx.body,
        ctx.session.companyId
      );

      return ctx.status(201, category);
    },
    {
      body: createCategorySchema,
      detail: { summary: "Crear empresa" },
    }
  )

  .patch(
    "/:id",
    async (ctx) => {
      if (!ctx.session || !ctx.session.companyId)
        return ctx.status(401, { message: "No autenticado" });

      const category = await CategoriesService.update(
        ctx.params.id,
        ctx.body,
        ctx.session.companyId
      );

      return ctx.status(200, category);
    },
    {
      params: z.object({ id: z.uuid() }),
      body: updateCategorySchema,
      detail: { summary: "Actualizar empresa" },
    }
  )

  .delete(
    "/:id",
    async (ctx) => {
      if (!ctx.session || !ctx.session.companyId)
        return ctx.status(401, { message: "No autenticado" });

      await CategoriesService.delete(ctx.params.id, ctx.session.companyId);

      return ctx.status(204);
    },
    {
      params: z.object({ id: z.uuid() }),
      detail: { summary: "Eliminar empresa" },
    }
  );
