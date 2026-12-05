import Elysia from "elysia";
import { ReasonPhrases, StatusCodes } from "http-status-codes";
import { z } from "zod";

import { errorHandler } from "@/app/api/[[...slugs]]/error-handler";
import { parseAsTablePage } from "@/lib/parsers";
import { Permission } from "@/lib/rbac/permissions";
import { hasAnyPermission, hasPermission } from "@/lib/rbac/roles";
import { idParamsSchema } from "@/lib/schemas";
import { PurchaseOrderDraftConflictError } from "@/models/purchase-orders/errors";
import { PurchaseOrdersService } from "@/models/purchase-orders/mvc/service";
import {
  createPurchaseOrderRequestSchema,
  purchaseOrderCreateKeyHeader,
  purchaseOrderRevisionSchema,
  purchaseOrderTransitionConfirmation,
  purchaseOrderTransitionHeader,
  purchaseReceiptRequestHeader,
  purchaseVariantOptionsQuerySchema,
  receivePurchaseOrderSchema,
  updatePurchaseOrderSchema,
} from "@/models/purchase-orders/schemas";
import { authPlugin } from "@/server/plugins/auth";

export const purchaseOrdersController = new Elysia({
  prefix: "/purchase-orders",
  detail: { tags: ["Órdenes de compra"] },
})
  .onError((ctx) => {
    if (ctx.error instanceof PurchaseOrderDraftConflictError) {
      return ctx.status(StatusCodes.CONFLICT, {
        code: PurchaseOrderDraftConflictError.code,
        message: ctx.error.message,
      });
    }
    return errorHandler(ctx);
  })
  .use(authPlugin)
  .get(
    "/",
    async ({ session, status }) => {
      if (!session?.companyId)
        return status(StatusCodes.UNAUTHORIZED, {
          message: ReasonPhrases.UNAUTHORIZED,
        });
      return status(
        StatusCodes.OK,
        await PurchaseOrdersService.list(session.companyId)
      );
    },
    { requirePermission: Permission.READ_ORDER }
  )
  .get(
    "/variant-options",
    async ({ session, query, status, set }) => {
      if (!session?.companyId || !session.role)
        return status(StatusCodes.UNAUTHORIZED, {
          message: ReasonPhrases.UNAUTHORIZED,
        });
      if (!hasAnyPermission(session.role, [Permission.CREATE_ORDER, Permission.UPDATE_ORDER]))
        return status(StatusCodes.FORBIDDEN, { message: ReasonPhrases.FORBIDDEN });

      set.headers["cache-control"] = "private, no-store";
      return PurchaseOrdersService.getVariantOptions(session.companyId, query.q);
    },
    {
      requireAuth: true,
      query: purchaseVariantOptionsQuerySchema,
      detail: { summary: "Buscar variantes para partidas de compra" },
    }
  )
  .get(
    "/:id",
    async ({ session, params, status }) => {
      if (!session?.companyId)
        return status(StatusCodes.UNAUTHORIZED, {
          message: ReasonPhrases.UNAUTHORIZED,
        });
      return status(
        StatusCodes.OK,
        await PurchaseOrdersService.get(params.id, session.companyId)
      );
    },
    { requirePermission: Permission.READ_ORDER, params: idParamsSchema }
  )
  .get(
    "/:id/receipt-options",
    async ({ session, params, query, status, set }) => {
      if (!session?.companyId || !session.role)
        return status(StatusCodes.UNAUTHORIZED, { message: ReasonPhrases.UNAUTHORIZED });
      if (!hasPermission(session.role, Permission.READ_ORDER))
        return status(StatusCodes.FORBIDDEN, { message: ReasonPhrases.FORBIDDEN });

      set.headers["cache-control"] = "private, no-store";
      const { order, lots, history } = await PurchaseOrdersService.getDetail(params.id, session.companyId, {
        canReceive: true,
        receiptPage: parseAsTablePage.parseServerSide(query.page),
        includeLots: hasPermission(session.role, Permission.READ_BATCH),
        includeMovements: hasPermission(session.role, Permission.READ_MOVEMENT),
      });
      return { status: order.status, items: order.items, lots, history };
    },
    { requirePermission: Permission.RECEIVE_ORDER, params: idParamsSchema, query: z.object({ page: z.string().optional() }) }
  )
  .post(
    "/",
    async ({ session, body, status, set }) => {
      if (!session?.companyId || !session.userId)
        return status(StatusCodes.UNAUTHORIZED, {
          message: ReasonPhrases.UNAUTHORIZED,
        });
      if (body.idempotencyKey) {
        set.headers[purchaseOrderCreateKeyHeader] = body.idempotencyKey;
      }
      return status(
        StatusCodes.CREATED,
        await PurchaseOrdersService.create(
          body,
          session.companyId,
          session.userId
        )
      );
    },
    {
      requirePermission: Permission.CREATE_ORDER,
      body: createPurchaseOrderRequestSchema,
    }
  )
  .patch(
    "/:id",
    async ({ session, params, body, status }) => {
      if (!session?.companyId)
        return status(StatusCodes.UNAUTHORIZED, {
          message: ReasonPhrases.UNAUTHORIZED,
        });
      return PurchaseOrdersService.update(params.id, body, session.companyId);
    },
    {
      requirePermission: Permission.UPDATE_ORDER,
      params: idParamsSchema,
      body: updatePurchaseOrderSchema,
    }
  )
  .post(
    "/:id/send",
    async ({ session, params, body, status, set }) => {
      if (!session?.companyId)
        return status(StatusCodes.UNAUTHORIZED, {
          message: ReasonPhrases.UNAUTHORIZED,
        });
      const order = await PurchaseOrdersService.send(params.id, session.companyId, body.expectedUpdatedAt);
      set.headers[purchaseOrderTransitionHeader] = purchaseOrderTransitionConfirmation(
        params.id, "send", body.expectedUpdatedAt
      );
      return status(StatusCodes.OK, order);
    },
    {
      requirePermission: Permission.APPROVE_ORDER,
      params: idParamsSchema,
      body: purchaseOrderRevisionSchema,
    }
  )
  .post(
    "/:id/receive",
    async ({ session, params, body, status, set }) => {
      if (!session?.companyId || !session.userId)
        return status(StatusCodes.UNAUTHORIZED, {
          message: ReasonPhrases.UNAUTHORIZED,
        });
      if (idParamsSchema.shape.id.safeParse(body.idempotencyKey).success) {
        set.headers[purchaseReceiptRequestHeader] = `${params.id}:${body.idempotencyKey}`;
      }
      return status(
        StatusCodes.OK,
        await PurchaseOrdersService.receive(
          params.id,
          body,
          session.companyId,
          session.userId
        )
      );
    },
    {
      requirePermission: Permission.RECEIVE_ORDER,
      params: idParamsSchema,
      body: receivePurchaseOrderSchema,
    }
  )
  .delete(
    "/:id",
    async ({ session, params, query, status, set }) => {
      if (!session?.companyId)
        return status(StatusCodes.UNAUTHORIZED, {
          message: ReasonPhrases.UNAUTHORIZED,
        });
      await PurchaseOrdersService.cancel(params.id, session.companyId, query.expectedUpdatedAt);
      set.headers[purchaseOrderTransitionHeader] = purchaseOrderTransitionConfirmation(
        params.id, "cancel", query.expectedUpdatedAt
      );
      return status(StatusCodes.NO_CONTENT);
    },
    {
      requirePermission: Permission.DELETE_ORDER,
      params: idParamsSchema,
      query: purchaseOrderRevisionSchema,
    }
  );
