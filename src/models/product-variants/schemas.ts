import {
  createSearchParamsCache,
  parseAsArrayOf,
  parseAsInteger,
  parseAsString,
  parseAsStringEnum,
} from "nuqs/server";
import * as z from "zod";

import { flagConfig } from "@/config/flag";
import { getFiltersStateParser, getSortingStateParser } from "@/lib/parsers";
import { ProductVariant } from "@/server/db/schema";

export const productVariantsSearchParamsCache = createSearchParamsCache({
  filterFlag: parseAsStringEnum(
    flagConfig.featureFlags.map((flag) => flag.value)
  ),
  page: parseAsInteger.withDefault(1),
  perPage: parseAsInteger.withDefault(10),
  sort: getSortingStateParser<ProductVariant>().withDefault([
    { id: "createdAt", desc: true },
  ]),
  name: parseAsString.withDefault(""),
  sku: parseAsString.withDefault(""),
  isActive: parseAsStringEnum(["true", "false"]).withDefault("true"),
  costPriceCents: parseAsArrayOf(parseAsInteger).withDefault([]),
  salePriceCents: parseAsArrayOf(parseAsInteger).withDefault([]),
  optionValueIds: parseAsArrayOf(parseAsString).withDefault([]),
  createdAt: parseAsArrayOf(parseAsInteger).withDefault([]),
  filters: getFiltersStateParser().withDefault([]),
  joinOperator: parseAsStringEnum(["and", "or"]).withDefault("and"),
});

export const createProductVariantSchema = z.object({
  sku: z.string().min(1, { error: "SKU es requerido" }).trim().meta({
    description: "SKU del producto",
  }),

  name: z.string().min(1, { error: "Nombre es requerido" }).trim().meta({
    description: "Nombre del producto",
  }),

  costPriceCents: z
    .number()
    .nonnegative({ error: "Precio de costo debe ser mayor a 0" })
    .positive({ error: "Precio de costo debe ser mayor a 0" })
    .meta({
      description: "Precio de costo del producto",
    }),

  salePriceCents: z
    .number()
    .nonnegative({ error: "Precio de venta debe ser mayor a 0" })
    .positive({ error: "Precio de venta debe ser mayor a 0" })
    .meta({
      description: "Precio de venta del producto",
    }),

  isActive: z.boolean().meta({
    description: "Indica si el producto está activo",
  }),

  optionValueIds: z.array(z.uuid()).meta({
    description: "IDs de los valores de opción asociados al producto",
  }),
});

export const updateProductVariantSchema = z.object({
  sku: z.string().min(1, { error: "SKU es requerido" }).trim().meta({
    description: "SKU del producto",
  }),

  name: z.string().min(1, { error: "Nombre es requerido" }).trim().meta({
    description: "Nombre del producto",
  }),

  costPriceCents: z
    .number()
    .nonnegative({ error: "Precio de costo debe ser mayor a 0" })
    .positive({ error: "Precio de costo debe ser mayor a 0" })
    .meta({
      description: "Precio de costo del producto",
    }),

  salePriceCents: z
    .number()
    .nonnegative({ error: "Precio de venta debe ser mayor a 0" })
    .positive({ error: "Precio de venta debe ser mayor a 0" })
    .meta({
      description: "Precio de venta del producto",
    }),

  isActive: z.boolean().meta({
    description: "Indica si el producto está activo",
  }),

  optionValueIds: z.array(z.uuid()).meta({
    description: "IDs de los valores de opción asociados al producto",
  }),
});

export const bulkCreateProductVariantsSchema = z.object({
  variants: z.array(createProductVariantSchema).min(1).meta({
    description: "Lista de productos a crear",
  }),
});

export type GetProductVariantsSchema = Awaited<
  ReturnType<typeof productVariantsSearchParamsCache.parse>
>;
export type CreateProductVariantSchema = z.infer<
  typeof createProductVariantSchema
>;
export type UpdateProductVariantSchema = z.infer<
  typeof updateProductVariantSchema
>;
export type BulkCreateProductVariantsSchema = z.infer<
  typeof bulkCreateProductVariantsSchema
>;
