import Elysia from "elysia";
import { ReasonPhrases, StatusCodes } from "http-status-codes";

import { errorHandler } from "@/app/api/[[...slugs]]/error-handler";
import { Permission } from "@/lib/rbac/permissions";
import { hasPermission } from "@/lib/rbac/roles";
import { InventoryAlertsService } from "@/models/inventory-alerts/mvc/service";
import { inventoryAlertIdSchema, inventoryAlertReadSchema } from "@/models/inventory-alerts/schemas";
import { authPlugin } from "@/server/plugins/auth";

export const inventoryAlertsController = new Elysia({
  prefix: "/inventory-alerts",
  detail: { tags: ["Alertas de inventario"] },
})
  .onError(errorHandler)
  .use(authPlugin)
  .get(
    "/",
    async ({ session, status }) => {
      if (!session?.companyId || !session.userId)
        return status(StatusCodes.UNAUTHORIZED, {
          message: ReasonPhrases.UNAUTHORIZED,
        });
      return status(
        StatusCodes.OK,
        await InventoryAlertsService.list(session.companyId, session.userId)
      );
    },
    { requirePermission: Permission.READ_ALERT }
  )
  .get(
    "/unread-count",
    async ({ session, status, set }) => {
      if (!session?.companyId || !session.userId || !session.role)
        return status(StatusCodes.UNAUTHORIZED, {
          message: ReasonPhrases.UNAUTHORIZED,
        });
      if (!hasPermission(session.role, Permission.READ_ALERT))
        return status(StatusCodes.FORBIDDEN, { message: ReasonPhrases.FORBIDDEN });

      set.headers["cache-control"] = "private, no-store";
      return {
        count: await InventoryAlertsService.getUnreadCount(session.companyId, session.userId),
      };
    },
    { requirePermission: Permission.READ_NOTIFICATIONS }
  )
  .post(
    "/read-all",
    async ({ session, status }) => {
      if (!session?.companyId || !session.userId || !session.role)
        return status(StatusCodes.UNAUTHORIZED, {
          message: ReasonPhrases.UNAUTHORIZED,
        });
      if (!hasPermission(session.role, Permission.READ_ALERT))
        return status(StatusCodes.FORBIDDEN, { message: ReasonPhrases.FORBIDDEN });

      await InventoryAlertsService.markAllRead(session.companyId, session.userId);
      return status(StatusCodes.NO_CONTENT);
    },
    { requirePermission: Permission.READ_NOTIFICATIONS }
  )
  .post(
    "/:id/read",
    async ({ session, params, body, status }) => {
      if (!session?.companyId || !session.userId || !session.role)
        return status(StatusCodes.UNAUTHORIZED, {
          message: ReasonPhrases.UNAUTHORIZED,
        });
      if (!hasPermission(session.role, Permission.READ_ALERT))
        return status(StatusCodes.FORBIDDEN, { message: ReasonPhrases.FORBIDDEN });

      await InventoryAlertsService.markRead(
        params.id,
        session.companyId,
        session.userId,
        body.expectedLastTriggeredAt
      );
      return status(StatusCodes.NO_CONTENT);
    },
    {
      requirePermission: Permission.READ_NOTIFICATIONS,
      params: inventoryAlertIdSchema,
      body: inventoryAlertReadSchema,
    }
  );
