import Elysia from "elysia";
import { ReasonPhrases, StatusCodes } from "http-status-codes";

import { errorHandler } from "@/app/api/[[...slugs]]/error-handler";
import { Permission } from "@/lib/rbac/permissions";
import { InventoryAlertsService } from "@/models/inventory-alerts/mvc/service";
import { inventoryAlertIdSchema } from "@/models/inventory-alerts/schemas";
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
  .post(
    "/:id/read",
    async ({ session, params, status }) => {
      if (!session?.companyId || !session.userId)
        return status(StatusCodes.UNAUTHORIZED, {
          message: ReasonPhrases.UNAUTHORIZED,
        });
      await InventoryAlertsService.markRead(
        params.id,
        session.companyId,
        session.userId
      );
      return status(StatusCodes.NO_CONTENT);
    },
    {
      requirePermission: Permission.READ_NOTIFICATIONS,
      params: inventoryAlertIdSchema,
    }
  );
