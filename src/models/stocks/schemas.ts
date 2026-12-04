import {
  createSearchParamsCache,
  parseAsArrayOf,
  parseAsString,
  parseAsStringEnum,
} from "nuqs/server";
import * as z from "zod";

import {
  getFiltersStateParser,
  getSortingStateParser,
  parseAsTablePage,
  parseAsTablePageSize,
} from "@/lib/parsers";
import { type Stock } from "@/server/db/schema";

export const stockSearchParamsCache = createSearchParamsCache({
  page: parseAsTablePage,
  perPage: parseAsTablePageSize,
  sort: getSortingStateParser<Stock>().withDefault([
    {
      id: "updatedAt",
      desc: true,
    },
  ]),
  quantity: parseAsArrayOf(parseAsString).withDefault([]),
  reservedQuantity: parseAsArrayOf(parseAsString).withDefault([]),
  // advanced filters
  productId: parseAsArrayOf(parseAsString).withDefault([]),
  variantId: parseAsArrayOf(parseAsString).withDefault([]),
  warehouseId: parseAsArrayOf(parseAsString).withDefault([]),
  filters: getFiltersStateParser().withDefault([]),
  joinOperator: parseAsStringEnum(["and", "or"]).withDefault("and"),
});

export const adjustStockSchema = z.object({
  productId: z.uuid().meta({
    description: "ID del producto",
  }),

  variantId: z.uuid().meta({
    description: "ID de la variante del producto",
  }),

  warehouseId: z.uuid().meta({
    description: "ID del almacén",
  }),

  quantity: z
    .number()
    .int()
    .max(2147483647)
    .nonnegative({ error: "La cantidad debe ser mayor o igual a 0" })
    .meta({
      description: "Cantidad actual en stock",
    }),

  reservedQuantity: z
    .number()
    .int()
    .max(2147483647)
    .nonnegative({ error: "Stock reservado debe ser mayor o igual a 0" })
    .meta({
      description: "Cantidad reservada del stock",
    }),
});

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
  .refine((data) => data.fromWarehouseId !== data.toWarehouseId, {
    error: "El almacén origen y destino no pueden ser el mismo",
    path: ["toWarehouseId"],
  });

export type GetStockSchema = Awaited<
  ReturnType<typeof stockSearchParamsCache.parse>
>;
export type AdjustStockSchema = z.infer<typeof adjustStockSchema>;
export type TransferStockSchema = z.infer<typeof transferStockSchema>;
