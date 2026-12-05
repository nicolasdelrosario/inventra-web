import {
  createSearchParamsCache,
  parseAsArrayOf,
  parseAsString,
  parseAsStringEnum,
} from "nuqs/server";
import z from "zod";

import { flagConfig } from "@/config/flag";
import { MovementReason, MovementType } from "@/core/constants";
import {
  getFiltersStateParser,
  getSortingStateParser,
  parseAsTablePage,
  parseAsTablePageSize,
} from "@/lib/parsers";
import { movementItemSchema } from "@/models/movement-items/schemas";
import { stockLocationSchema } from "@/models/stocks/schemas";
import { type Movement } from "@/server/db/schema";

export const movementsSearchParamsCache = createSearchParamsCache({
  filterFlag: parseAsStringEnum(
    flagConfig.featureFlags.map((flag) => flag.value)
  ),
  page: parseAsTablePage,
  perPage: parseAsTablePageSize,
  sort: getSortingStateParser<Movement>().withDefault([
    {
      id: "createdAt",
      desc: true,
    },
  ]),

  type: parseAsArrayOf(
    parseAsStringEnum(Object.values(MovementType))
  ).withDefault([]),
  reason: parseAsArrayOf(
    parseAsStringEnum(Object.values(MovementReason))
  ).withDefault([]),
  referenceNumber: parseAsString.withDefault(""),
  createdAt: parseAsArrayOf(parseAsString).withDefault([]),

  warehouseOriginId: parseAsArrayOf(parseAsString).withDefault([]),
  warehouseDestinationId: parseAsArrayOf(parseAsString).withDefault([]),
  responsibleUserId: parseAsArrayOf(parseAsString).withDefault([]),

  filters: getFiltersStateParser().withDefault([]),
  joinOperator: parseAsStringEnum(["and", "or"]).withDefault("and"),
});

export const inactiveMovementCatalogCode = "INACTIVE_MOVEMENT_CATALOG";
export const movementRequestKeyHeader = "x-inventra-movement-key";

export const createMovementSchema = z
  .object({
    type: z.enum(MovementType).meta({ description: "Tipo de movimiento" }),

    reason: z
      .enum(MovementReason)
      .meta({ description: "Motivo del movimiento" }),

    referenceNumber: z
      .string()
      .nullable()
      .optional()
      .meta({ description: "Número de referencia" }),

    notes: z.string().nullable().optional().meta({ description: "Notas" }),

    warehouseOriginId: z
      .uuid()
      .toLowerCase()
      .nullable()
      .optional()
      .meta({ description: "ID del almacén de origen" }),

    warehouseDestinationId: z
      .uuid()
      .toLowerCase()
      .nullable()
      .optional()
      .meta({ description: "ID del almacén de destino" }),

    responsibleUserId: z
      .uuid()
      .nullable()
      .optional()
      .meta({ description: "ID del usuario responsable" }),

    items: z
      .array(movementItemSchema)
      .min(1, { error: "Debe haber al menos un item" })
      .meta({ description: "Items" }),
  })
  .superRefine((data, ctx) => {
    const requiresOrigin = data.type !== MovementType.ENTRY;
    if (requiresOrigin !== Boolean(data.warehouseOriginId)) {
      ctx.addIssue({
        code: "custom",
        message: requiresOrigin
          ? "Selecciona el almacén origen."
          : "Una entrada solo admite almacén destino.",
        path: ["warehouseOriginId"],
      });
    }

    const requiresDestination = data.type !== MovementType.EXIT;
    if (requiresDestination !== Boolean(data.warehouseDestinationId)) {
      ctx.addIssue({
        code: "custom",
        message: requiresDestination
          ? "Selecciona el almacén destino."
          : "Una salida solo admite almacén origen.",
        path: ["warehouseDestinationId"],
      });
    }

    if (
      data.type === MovementType.TRANSFER &&
      data.warehouseOriginId &&
      data.warehouseOriginId === data.warehouseDestinationId
    ) {
      ctx.addIssue({
        code: "custom",
        message: "El almacén destino debe ser distinto del origen.",
        path: ["warehouseDestinationId"],
      });
    }
  });

export type GetMovementsSchema = Awaited<
  ReturnType<typeof movementsSearchParamsCache.parse>
>;

export type CreateMovementSchema = z.infer<typeof createMovementSchema>;

export const retryableMovementSchema = createMovementSchema.safeExtend({
  idempotencyKey: z.uuid().toLowerCase(),
});

export const createMovementRequestSchema = createMovementSchema.safeExtend({
  idempotencyKey: retryableMovementSchema.shape.idempotencyKey.optional(),
});

export type RetryableMovement = z.infer<typeof retryableMovementSchema>;
export type CreateMovementRequest = z.infer<typeof createMovementRequestSchema>;

export const movementLotOptionsSchema = stockLocationSchema.extend({
  type: z.enum(MovementType),
});

export type MovementLotOptions = z.infer<typeof movementLotOptionsSchema>;
