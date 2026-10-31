import Elysia from "elysia";
import { ReasonPhrases, StatusCodes } from "http-status-codes";

import { errorHandler } from "@/app/api/[[...slugs]]/error-handler";
import { Permission } from "@/lib/rbac/permissions";
import { StocksService } from "@/models/stocks/mvc/service";
import {
  adjustStockSchema,
  transferStockSchema,
} from "@/models/stocks/schemas";
import { authPlugin } from "@/server/plugins/auth";

export const stocksController = new Elysia({
  prefix: "/stocks",
  detail: { tags: ["Stock"], description: "Gestión de stock e inventario." },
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

      const stocks = await StocksService.get(ctx.session.companyId);

      return ctx.status(StatusCodes.OK, stocks);
    },
    {
      requirePermission: Permission.READ_STOCK,
      detail: {
        summary: "Obtener stocks",
        description: "Obtiene los niveles de stock para todos los productos.",
      },
    }
  )

  .post(
    "/adjust",
    async (ctx) => {
      if (!ctx.session || !ctx.session.companyId || !ctx.session.userId)
        return ctx.status(StatusCodes.UNAUTHORIZED, {
          message: ReasonPhrases.UNAUTHORIZED,
        });

      const stock = await StocksService.adjust(
        ctx.body,
        ctx.session.companyId,
        ctx.session.userId
      );
      return ctx.status(StatusCodes.OK, stock);
    },
    {
      requirePermission: Permission.ADJUST_STOCK,
      body: adjustStockSchema,
      detail: {
        summary: "Ajustar stock",
        description:
          "Corrige manualmente la cantidad de un producto en un almacén.",
      },
    }
  )

  .post(
    "/transfer",
    async (ctx) => {
      if (!ctx.session || !ctx.session.companyId || !ctx.session.userId)
        return ctx.status(StatusCodes.UNAUTHORIZED, {
          message: ReasonPhrases.UNAUTHORIZED,
        });

      await StocksService.transfer(
        ctx.body,
        ctx.session.companyId,
        ctx.session.userId
      );
      return ctx.status(StatusCodes.NO_CONTENT);
    },
    {
      requirePermission: Permission.TRANSFER_STOCK,
      body: transferStockSchema,
      detail: {
        summary: "Transferir stock",
        description: "Transfiere unidades de un almacén a otro.",
      },
    }
  );
