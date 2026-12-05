import Elysia from "elysia";
import { ReasonPhrases, StatusCodes } from "http-status-codes";

import { errorHandler } from "@/app/api/[[...slugs]]/error-handler";
import { Permission } from "@/lib/rbac/permissions";
import { idParamsSchema } from "@/lib/schemas";
import { MovementCatalogConflictError } from "@/models/movements/catalog-conflict";
import { MovementReferenceInUseError, MovementsService } from "@/models/movements/mvc/service";
import { createMovementRequestSchema, movementLotOptionsSchema, movementRequestKeyHeader } from "@/models/movements/schemas";
import { authPlugin } from "@/server/plugins/auth";

export const movementsController = new Elysia({
  prefix: "/movements",
  detail: {
    tags: ["Movimientos"],
    description: "Gestión de movimientos de inventario.",
  },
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

      const movements = await MovementsService.get(ctx.session.companyId);

      return ctx.status(StatusCodes.OK as 200, movements);
    },
    {
      requirePermission: Permission.READ_MOVEMENT,
      detail: {
        summary: "Obtener movimientos",
        description: "Obtiene todos los movimientos de la empresa actual.",
      },
    }
  )

  .get(
    "/lot-options",
    async (ctx) => {
      if (!ctx.session?.companyId)
        return ctx.status(StatusCodes.UNAUTHORIZED, { message: ReasonPhrases.UNAUTHORIZED });

      return ctx.status(200, await MovementsService.getLotOptions(ctx.query, ctx.session.companyId));
    },
    {
      requirePermission: Permission.READ_BATCH,
      query: movementLotOptionsSchema,
      detail: { summary: "Consultar lotes de una posición para un movimiento" },
    }
  )

  .get(
    "/:id",
    async (ctx) => {
      if (!ctx.session || !ctx.session.companyId)
        return ctx.status(StatusCodes.UNAUTHORIZED, {
          message: ReasonPhrases.UNAUTHORIZED,
        });

      const movement = await MovementsService.getById(
        ctx.params.id,
        ctx.session.companyId
      );

      return ctx.status(StatusCodes.OK as 200, movement);
    },
    {
      requirePermission: Permission.READ_MOVEMENT,
      params: idParamsSchema,
      detail: {
        summary: "Obtener movimiento por ID",
        description: "Obtiene un movimiento específico con sus items.",
      },
    }
  )

  .post(
    "/",
    async (ctx) => {
      if (!ctx.session || !ctx.session.companyId || !ctx.session.userId)
        return ctx.status(StatusCodes.UNAUTHORIZED, {
          message: ReasonPhrases.UNAUTHORIZED,
        });

      if (ctx.body.idempotencyKey) {
        ctx.set.headers[movementRequestKeyHeader] = ctx.body.idempotencyKey;
      }
      try {
        const movement = await MovementsService.create(
          ctx.body,
          ctx.session.companyId,
          ctx.session.userId
        );
        return ctx.status(StatusCodes.CREATED, movement);
      } catch (error) {
        if (error instanceof MovementCatalogConflictError) {
          return ctx.status(StatusCodes.CONFLICT, { ...error.selection, message: error.message });
        }
        if (error instanceof MovementReferenceInUseError) {
          return ctx.status(StatusCodes.CONFLICT, {
            message: error.message,
            field: "referenceNumber" as const,
          });
        }
        throw error;
      }
    },
    {
      requirePermission: Permission.CREATE_MOVEMENT,
      body: createMovementRequestSchema,
      detail: {
        summary: "Crear movimiento",
        description: "Crea un nuevo movimiento de inventario.",
      },
    }
  );
