import Elysia from "elysia";
import { ReasonPhrases, StatusCodes } from "http-status-codes";

import { errorHandler } from "@/app/api/[[...slugs]]/error-handler";
import { Permission } from "@/lib/rbac/permissions";
import { errorResponseSchema } from "@/lib/schemas";
import { StocksService } from "@/models/stocks/mvc/service";
import {
  adjustStockRequestSchema,
  stockAdjustmentKeyHeader,
  stockBalanceResponseSchema,
  stockLocationSchema,
  stockTransferKeyHeader,
  stockTransferMovementPrefix,
  transferStockRequestSchema,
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

  .get(
    "/balance",
    async (ctx) => {
      if (!ctx.session?.companyId)
        return ctx.status(StatusCodes.UNAUTHORIZED, { message: ReasonPhrases.UNAUTHORIZED });

      const balance = await StocksService.getBalance(ctx.query, ctx.session.companyId);
      return ctx.status(200, balance);
    },
    {
      requirePermission: Permission.READ_STOCK,
      query: stockLocationSchema,
      response: { 200: stockBalanceResponseSchema, 401: errorResponseSchema },
      detail: { summary: "Consultar saldo y disponibilidad de una posición" },
    }
  )

  .post(
    "/adjust",
    async (ctx) => {
      if (!ctx.session || !ctx.session.companyId || !ctx.session.userId)
        return ctx.status(StatusCodes.UNAUTHORIZED, {
          message: ReasonPhrases.UNAUTHORIZED,
        });

      const { idempotencyKey, expectedBalance } = ctx.body;
      if (idempotencyKey && expectedBalance) {
        ctx.set.headers[stockAdjustmentKeyHeader] = idempotencyKey;
        await StocksService.confirmAdjustment(
          { ...ctx.body, idempotencyKey, expectedBalance },
          ctx.session.companyId,
          ctx.session.userId
        );
        return ctx.status(StatusCodes.NO_CONTENT);
      }

      const stock = await StocksService.adjust(
        ctx.body,
        ctx.session.companyId,
        ctx.session.userId
      );
      return ctx.status(StatusCodes.OK, stock);
    },
    {
      requirePermission: Permission.ADJUST_STOCK,
      body: adjustStockRequestSchema,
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

      if (ctx.body.idempotencyKey) {
        ctx.set.headers[stockTransferKeyHeader] = ctx.body.idempotencyKey.toLowerCase();
      }
      const movement = await StocksService.transfer(
        ctx.body,
        ctx.session.companyId,
        ctx.session.userId
      );
      return new Response(null, {
        status: StatusCodes.NO_CONTENT,
        headers: { Location: stockTransferMovementPrefix + movement.id },
      });
    },
    {
      requirePermission: Permission.TRANSFER_STOCK,
      body: transferStockRequestSchema,
      detail: {
        summary: "Transferir stock",
        description: "Transfiere unidades de un almacén a otro.",
      },
    }
  );
