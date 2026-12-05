import {
  createSearchParamsCache,
  parseAsArrayOf,
  parseAsString,
  parseAsStringEnum,
} from "nuqs/server";
import * as z from "zod";

import { flagConfig } from "@/config/flag";
import {
  getFiltersStateParser,
  getSortingStateParser,
  parseAsTablePage,
  parseAsTablePageSize,
} from "@/lib/parsers";
import { type Stock } from "@/server/db/schema";

export const stockSearchParamsCache = createSearchParamsCache({
  filterFlag: parseAsStringEnum(
    flagConfig.featureFlags.map((flag) => flag.value)
  ),
  page: parseAsTablePage,
  perPage: parseAsTablePageSize,
  stockId: parseAsString,
  stockProductId: parseAsString,
  sort: getSortingStateParser<Stock>().withDefault([
    {
      id: "updatedAt",
      desc: true,
    },
  ]),
  quantity: parseAsArrayOf(parseAsString).withDefault([]),
  reservedQuantity: parseAsArrayOf(parseAsString).withDefault([]),
  productId: parseAsArrayOf(parseAsString).withDefault([]),
  variantId: parseAsArrayOf(parseAsString).withDefault([]),
  variantSku: parseAsString.withDefault(""),
  warehouseId: parseAsArrayOf(parseAsString).withDefault([]),
  filters: getFiltersStateParser().withDefault([]),
  joinOperator: parseAsStringEnum(["and", "or"]).withDefault("and"),
});

export const stockLocationSchema = z.object({
  productId: z.uuid().meta({
    description: "ID del producto",
  }),

  variantId: z.uuid().meta({
    description: "ID de la variante del producto",
  }),

  warehouseId: z.uuid().meta({
    description: "ID del almacén",
  }),
});

const stockBalanceSchema = z.object({
  quantity: z
    .number({ error: "Ingresa la cantidad final." })
    .int({ error: "Ingresa una cantidad entera." })
    .max(2147483647, { error: "La cantidad no puede superar 2 147 483 647 unidades." })
    .nonnegative({ error: "La cantidad debe ser mayor o igual a 0" })
    .meta({
      description: "Cantidad actual en stock",
    }),

  reservedQuantity: z
    .number({ error: "Ingresa la cantidad reservada final." })
    .int({ error: "Ingresa una cantidad reservada entera." })
    .max(2147483647, { error: "La reserva no puede superar 2 147 483 647 unidades." })
    .nonnegative({ error: "Stock reservado debe ser mayor o igual a 0" })
    .meta({
      description: "Cantidad reservada del stock",
    }),
});

export const stockBalanceResponseSchema = stockBalanceSchema.extend({
  hasLots: z.boolean(),
  transferableQuantity: z.number().int().nonnegative(),
});

export const adjustStockSchema = stockLocationSchema
  .extend({ ...stockBalanceSchema.shape, expectedBalance: stockBalanceSchema.optional() })
  .refine((data) => data.reservedQuantity <= data.quantity, {
    error: "El stock reservado no puede superar la cantidad",
    path: ["reservedQuantity"],
  });

export const retryableAdjustStockSchema = adjustStockSchema.safeExtend({
  idempotencyKey: z.uuid().toLowerCase(),
  expectedBalance: stockBalanceSchema,
});
export const adjustStockRequestSchema = adjustStockSchema.safeExtend({
  idempotencyKey: retryableAdjustStockSchema.shape.idempotencyKey.optional(),
}).refine(({ idempotencyKey, expectedBalance }) => !idempotencyKey || Boolean(expectedBalance), {
  path: ["expectedBalance"],
  message: "Indica el saldo de referencia del ajuste.",
});
export const stockAdjustmentKeyHeader = "x-inventra-adjustment-key";
export const stockAdjustmentKeyReused = "STOCK_ADJUSTMENT_KEY_REUSED";

export const transferStockSchema = z
  .object({
    productId: z.uuid().meta({
      description: "ID del producto",
    }),

    variantId: z.uuid().meta({
      description: "ID de la variante del producto",
    }),

    fromWarehouseId: z.uuid().meta({
      description: "ID del almacén origen",
    }),

    toWarehouseId: z.uuid().meta({
      description: "ID del almacén destino",
    }),

    quantity: z
      .number()
      .int()
      .max(2147483647)
      .positive({ error: "La cantidad a transferir debe ser mayor a 0" })
      .meta({
        description: "Cantidad a transferir",
      }),
  })
  .refine((data) => data.fromWarehouseId.toLowerCase() !== data.toWarehouseId.toLowerCase(), {
    error: "El almacén origen y destino no pueden ser el mismo",
    path: ["toWarehouseId"],
  });

export const retryableTransferStockSchema = transferStockSchema.safeExtend({
  idempotencyKey: z.uuid(),
});

export const stockTransferKeyHeader = "x-inventra-transfer-key";
export const stockTransferMovementPrefix = "/api/v1/movements/";

export const transferStockRequestSchema = transferStockSchema.safeExtend({
  idempotencyKey: retryableTransferStockSchema.shape.idempotencyKey.optional(),
});

export type GetStockSchema = Awaited<
  ReturnType<typeof stockSearchParamsCache.parse>
>;
export type AdjustStockSchema = z.infer<typeof adjustStockSchema>;
export type RetryableAdjustStock = z.infer<typeof retryableAdjustStockSchema>;
export type StockLocation = z.infer<typeof stockLocationSchema>;
export type TransferStockSchema = z.infer<typeof transferStockSchema>;
export type RetryableTransferStock = z.infer<typeof retryableTransferStockSchema>;
export type TransferStockRequest = z.infer<typeof transferStockRequestSchema>;
