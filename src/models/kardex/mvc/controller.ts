import Elysia from "elysia";
import { ReasonPhrases, StatusCodes } from "http-status-codes";

import { errorHandler } from "@/app/api/[[...slugs]]/error-handler";
import { Permission } from "@/lib/rbac/permissions";
import { idParamsSchema } from "@/lib/schemas";
import { KardexService } from "@/models/kardex/mvc/service";
import { kardexSearchParamsCache } from "@/models/kardex/schemas";
import { authPlugin } from "@/server/plugins/auth";

export const kardexController = new Elysia({
  prefix: "/kardex",
  detail: {
    tags: ["Kardex"],
    description: "Consulta histórica de movimientos de inventario.",
  },
})
  .onError(errorHandler)

  .use(authPlugin)

  .get(
    "/",

    async (ctx) => {
      if (!ctx.session || !ctx.session.companyId) {
        return ctx.status(StatusCodes.UNAUTHORIZED, {
          message: ReasonPhrases.UNAUTHORIZED,
        });
      }

      const search = kardexSearchParamsCache.parse(ctx.query);

      const result = await KardexService.getAll(search, ctx.session.companyId);

      return ctx.status(StatusCodes.OK as 200, result);
    },

    {
      requirePermission: Permission.READ_KARDEX,
      detail: {
        summary: "Obtener kardex",
        description: "Obtiene el historial kardex de la empresa.",
      },
    }
  )

  .get(
    "/:id",
    async (ctx) => {
      if (!ctx.session || !ctx.session.companyId) {
        return ctx.status(StatusCodes.UNAUTHORIZED, {
          message: ReasonPhrases.UNAUTHORIZED,
        });
      }

      const entry = await KardexService.getById(
        ctx.params.id,
        ctx.session.companyId
      );

      return ctx.status(StatusCodes.OK as 200, entry);
    },
    {
      requirePermission: Permission.READ_KARDEX,
      params: idParamsSchema,

      detail: {
        summary: "Obtener registro kardex por ID",
        description: "Obtiene un registro específico del kardex.",
      },
    }
  )

  .get(
    "/movement/:id",
    async (ctx) => {
      if (!ctx.session || !ctx.session.companyId) {
        return ctx.status(StatusCodes.UNAUTHORIZED, {
          message: ReasonPhrases.UNAUTHORIZED,
        });
      }

      const entries = await KardexService.getMovementHistory(
        ctx.params.id,
        ctx.session.companyId
      );

      return ctx.status(StatusCodes.OK as 200, entries);
    },
    {
      requirePermission: Permission.READ_KARDEX,
      params: idParamsSchema,
      detail: {
        summary: "Obtener historial kardex de movimiento",

        description:
          "Obtiene todos los registros kardex asociados a un movimiento.",
      },
    }
  )

  .get(
    "/product/:id",
    async (ctx) => {
      if (!ctx.session || !ctx.session.companyId) {
        return ctx.status(StatusCodes.UNAUTHORIZED, {
          message: ReasonPhrases.UNAUTHORIZED,
        });
      }

      const entries = await KardexService.getProductHistory(
        ctx.params.id,
        ctx.session.companyId
      );

      return ctx.status(StatusCodes.OK as 200, entries);
    },

    {
      requirePermission: Permission.READ_KARDEX,
      params: idParamsSchema,
      detail: {
        summary: "Obtener historial kardex de producto",
        description: "Obtiene el historial kardex de un producto.",
      },
    }
  )

  .get(
    "/warehouse/:id",
    async (ctx) => {
      if (!ctx.session || !ctx.session.companyId) {
        return ctx.status(StatusCodes.UNAUTHORIZED, {
          message: ReasonPhrases.UNAUTHORIZED,
        });
      }

      const entries = await KardexService.getWarehouseHistory(
        ctx.params.id,
        ctx.session.companyId
      );

      return ctx.status(StatusCodes.OK as 200, entries);
    },

    {
      requirePermission: Permission.READ_KARDEX,
      params: idParamsSchema,
      detail: {
        summary: "Obtener historial kardex de almacén",
        description: "Obtiene el historial kardex de un almacén.",
      },
    }
  );
