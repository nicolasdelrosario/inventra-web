import { Elysia } from "elysia";
import { ReasonPhrases, StatusCodes } from "http-status-codes";

import { errorHandler } from "@/app/api/[[...slugs]]/error-handler";
import { CompaniesService } from "@/models/companies/mvc/service";
import {
  createCompanySchema,
  updateCompanySchema,
} from "@/models/companies/schemas";
import { authPlugin } from "@/server/plugins/auth";

export const companiesController = new Elysia({
  prefix: "/companies",
  detail: { tags: ["Empresas"], description: "Gestión de empresas." },
})
  .onError(errorHandler)
  .use(authPlugin)

  .get(
    "/my-company",
    async (ctx) => {
      if (!ctx.session || !ctx.session.companyId) {
        return ctx.status(StatusCodes.UNAUTHORIZED, {
          message: ReasonPhrases.UNAUTHORIZED,
        });
      }

      const company = await CompaniesService.getById(ctx.session.companyId);

      return ctx.status(StatusCodes.OK as 200, company);
    },
    {
      detail: {
        summary: "Ver empresa actual",
        description: "Obtiene la empresa actual del usuario autenticado.",
      },
    }
  )

  .post(
    "/",
    async (ctx) => {
      if (!ctx.session || !ctx.session.companyId) {
        return ctx.status(StatusCodes.UNAUTHORIZED, {
          message: ReasonPhrases.UNAUTHORIZED,
        });
      }

      const company = await CompaniesService.create(
        ctx.session.userId,
        ctx.body
      );
      return ctx.status(StatusCodes.CREATED, company);
    },
    {
      body: createCompanySchema,
      detail: {
        summary: "Crear empresa",
        description: "Crea una nueva empresa para el usuario autenticado.",
      },
    }
  )

  .patch(
    "/my-company",
    async (ctx) => {
      if (!ctx.session || !ctx.session.companyId) {
        return ctx.status(StatusCodes.UNAUTHORIZED, {
          message: ReasonPhrases.UNAUTHORIZED,
        });
      }

      const company = await CompaniesService.update(
        ctx.session.companyId,
        ctx.body
      );
      return ctx.status(StatusCodes.OK, company);
    },
    {
      body: updateCompanySchema,
      detail: {
        summary: "Actualizar empresa",
        description: "Actualiza la empresa actual del usuario autenticado.",
      },
    }
  );
