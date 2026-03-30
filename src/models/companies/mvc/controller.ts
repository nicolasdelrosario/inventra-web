import { Elysia, t } from "elysia";
import { ReasonPhrases, StatusCodes } from "http-status-codes";

import { Permission } from "@/lib/rbac/permissions";
import { CompanyService } from "@/models/companies/mvc/service";
import {
  changeMemberRoleSchema,
  createCompanySchema,
  inviteMemberSchema,
  updateCompanySchema,
} from "@/models/companies/schemas";
import { authPlugin } from "@/server/plugins/auth";

export const companiesController = new Elysia({
  prefix: "/companies",
  detail: { tags: ["Companies"], description: "Gestión de empresas." },
})
  .use(authPlugin)

  .get(
    "/",
    async (ctx) => {
      if (!ctx.session || !ctx.session.companyId)
        return ctx.status(StatusCodes.UNAUTHORIZED, {
          message: ReasonPhrases.UNAUTHORIZED,
        });

      const categories = await CompanyService.get(ctx.session.companyId);

      return ctx.status(StatusCodes.OK as 200, categories);
    },
    {
      detail: { summary: "Obtener categorías" },
    }
  )

  .post(
    "/",
    async (ctx) => {
      if (!ctx.session) return ctx.status(401, { message: "No autenticado" });

      const company = await CompanyService.createCompany(
        ctx.session.userId,
        ctx.body
      );
      return ctx.status(201, company);
    },
    {
      body: createCompanySchema,
      detail: { summary: "Crear empresa" },
    }
  )

  .get(
    "/mi-empresa",
    async (ctx) => {
      if (!ctx.session?.companyId)
        return ctx.status(400, { message: "No tienes una empresa activa" });

      const company = await CompanyService.getCompanyById(
        ctx.session.companyId,
        ctx.session.userId
      );
      return ctx.status(200, company);
    },
    {
      requirePermission: Permission.READ_COMPANY_SETTINGS,
      detail: { summary: "Ver empresa actual" },
    }
  )

  .patch(
    "/mi-empresa",
    async (ctx) => {
      if (!ctx.session?.companyId)
        return ctx.status(400, { message: "No tienes una empresa activa" });

      const company = await CompanyService.updateCompany(
        ctx.session.companyId,
        ctx.body
      );
      return ctx.status(200, company);
    },
    {
      body: updateCompanySchema,
      requirePermission: Permission.MANAGE_COMPANY_SETTINGS,
      detail: { summary: "Actualizar empresa" },
    }
  )

  .post(
    "/mi-empresa/miembros",
    async (ctx) => {
      if (!ctx.session?.companyId)
        return ctx.status(400, { message: "No tienes una empresa activa" });

      const membership = await CompanyService.inviteMember(
        ctx.session.companyId,
        ctx.body
      );
      return ctx.status(201, membership);
    },
    {
      body: inviteMemberSchema,
      requirePermission: Permission.INVITE_USER,
      detail: { summary: "Invitar miembro" },
    }
  )

  .patch(
    "/mi-empresa/miembros/:userId/rol",
    async (ctx) => {
      if (!ctx.session?.companyId)
        return ctx.status(400, { message: "No tienes una empresa activa" });

      if (ctx.params.userId === ctx.session.userId) {
        return ctx.status(400, {
          message: "No puedes cambiar tu propio rol",
        });
      }

      const membership = await CompanyService.changeMemberRole(
        ctx.session.companyId,
        ctx.params.userId,
        ctx.body
      );
      return ctx.status(200, membership);
    },
    {
      body: changeMemberRoleSchema,
      params: t.Object({ userId: t.String({ format: "uuid" }) }),
      requirePermission: Permission.CHANGE_USER_ROLE,
      detail: { summary: "Cambiar rol de miembro" },
    }
  )

  .patch(
    "/mi-empresa/miembros/:userId/desactivar",
    async (ctx) => {
      if (!ctx.session?.companyId)
        return ctx.status(400, { message: "No tienes una empresa activa" });

      if (ctx.params.userId === ctx.session.userId) {
        return ctx.status(400, {
          message: "No puedes desactivarte a ti mismo",
        });
      }

      const membership = await CompanyService.deactivateMember(
        ctx.session.companyId,
        ctx.params.userId
      );
      return ctx.status(204, membership);
    },
    {
      params: t.Object({ userId: t.String({ format: "uuid" }) }),
      requirePermission: Permission.TOGGLE_USER_STATUS,
      detail: { summary: "Desactivar miembro" },
    }
  );
