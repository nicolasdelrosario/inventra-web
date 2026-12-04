import {
  createSearchParamsCache,
  parseAsArrayOf,
  parseAsInteger,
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
import { ProductVariant } from "@/server/db/schema";

const priceCentsSchema = z.number().int().positive().max(2_147_483_647);

export const productVariantsSearchParamsCache = createSearchParamsCache({
  filterFlag: parseAsStringEnum(
    flagConfig.featureFlags.map((flag) => flag.value)
  ),
  page: parseAsTablePage,
  perPage: parseAsTablePageSize,
  sort: getSortingStateParser<ProductVariant>().withDefault([
    { id: "createdAt", desc: true },
  ]),
  name: parseAsString.withDefault(""),
  sku: parseAsString.withDefault(""),
  isActive: parseAsStringEnum(["true", "false"]).withDefault("true"),
  costPriceCents: parseAsArrayOf(parseAsString).withDefault([]),
  salePriceCents: parseAsArrayOf(parseAsString).withDefault([]),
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

  costPriceCents: priceCentsSchema
    .meta({
      description: "Precio de costo del producto",
    }),

  salePriceCents: priceCentsSchema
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

  costPriceCents: priceCentsSchema
    .meta({
      description: "Precio de costo del producto",
    }),

  salePriceCents: priceCentsSchema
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
