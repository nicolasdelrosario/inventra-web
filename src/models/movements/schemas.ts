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
      .nullable()
      .optional()
      .meta({ description: "ID del almacén de origen" }),

    warehouseDestinationId: z
      .uuid()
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
    if (data.type === MovementType.ENTRY && !data.warehouseDestinationId) {
      ctx.addIssue({
        code: "custom",
        message: "Warehouse destino es requerido",
        path: ["warehouseDestinationId"],
      });
    }

    if (data.type === MovementType.EXIT && !data.warehouseOriginId) {
      ctx.addIssue({
        code: "custom",
        message: "Warehouse origen es requerido",
        path: ["warehouseOriginId"],
      });
    }

    if (data.type === MovementType.TRANSFER) {
      if (!data.warehouseOriginId || !data.warehouseDestinationId) {
        ctx.addIssue({
          code: "custom",
          message: "Transfer requiere ambos warehouses",
          path: ["warehouseOriginId"],
        });
      }

      if (
        data.warehouseOriginId &&
        data.warehouseDestinationId &&
        data.warehouseOriginId === data.warehouseDestinationId
      ) {
        ctx.addIssue({
          code: "custom",
          message: "Origen y destino no pueden ser iguales",
          path: ["warehouseDestinationId"],
        });
      }
    }
  });

export type GetMovementsSchema = Awaited<
  ReturnType<typeof movementsSearchParamsCache.parse>
>;

export type CreateMovementSchema = z.infer<typeof createMovementSchema>;

export const movementLotOptionsSchema = stockLocationSchema.extend({
  type: z.enum(MovementType),
});

export type MovementLotOptions = z.infer<typeof movementLotOptionsSchema>;
