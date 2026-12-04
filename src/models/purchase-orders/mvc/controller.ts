import Elysia from "elysia";
import { ReasonPhrases, StatusCodes } from "http-status-codes";

import { errorHandler } from "@/app/api/[[...slugs]]/error-handler";
import { Permission } from "@/lib/rbac/permissions";
import { hasAnyPermission } from "@/lib/rbac/roles";
import { idParamsSchema } from "@/lib/schemas";
import { PurchaseOrdersService } from "@/models/purchase-orders/mvc/service";
import {
  createPurchaseOrderSchema,
  purchaseVariantOptionsQuerySchema,
  receivePurchaseOrderSchema,
} from "@/models/purchase-orders/schemas";
import { authPlugin } from "@/server/plugins/auth";

export const purchaseOrdersController = new Elysia({
  prefix: "/purchase-orders",
  detail: { tags: ["Órdenes de compra"] },
})
  .onError(errorHandler)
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
  .post(
    "/",
    async ({ session, body, status }) => {
      if (!session?.companyId || !session.userId)
        return status(StatusCodes.UNAUTHORIZED, {
          message: ReasonPhrases.UNAUTHORIZED,
        });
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
      body: createPurchaseOrderSchema,
    }
  )
  .patch(
    "/:id",
    async ({ session, params, body, status }) => {
      if (!session?.companyId)
        return status(StatusCodes.UNAUTHORIZED, {
          message: ReasonPhrases.UNAUTHORIZED,
        });
      return status(
        StatusCodes.OK,
        await PurchaseOrdersService.update(params.id, body, session.companyId)
      );
    },
    {
      requirePermission: Permission.UPDATE_ORDER,
      params: idParamsSchema,
      body: createPurchaseOrderSchema,
    }
  )
  .post(
    "/:id/send",
    async ({ session, params, status }) => {
      if (!session?.companyId)
        return status(StatusCodes.UNAUTHORIZED, {
          message: ReasonPhrases.UNAUTHORIZED,
        });
      return status(
        StatusCodes.OK,
        await PurchaseOrdersService.send(params.id, session.companyId)
      );
    },
    { requirePermission: Permission.APPROVE_ORDER, params: idParamsSchema }
  )
  .post(
    "/:id/receive",
    async ({ session, params, body, status }) => {
      if (!session?.companyId || !session.userId)
        return status(StatusCodes.UNAUTHORIZED, {
          message: ReasonPhrases.UNAUTHORIZED,
        });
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
    async ({ session, params, status }) => {
      if (!session?.companyId)
        return status(StatusCodes.UNAUTHORIZED, {
          message: ReasonPhrases.UNAUTHORIZED,
        });
      await PurchaseOrdersService.cancel(params.id, session.companyId);
      return status(StatusCodes.NO_CONTENT);
    },
    { requirePermission: Permission.DELETE_ORDER, params: idParamsSchema }
  );
