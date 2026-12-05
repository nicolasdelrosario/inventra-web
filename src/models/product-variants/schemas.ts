import {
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
import { createScopedTableSearch } from "@/lib/scoped-table-search";
import { MAX_GENERATED_VARIANTS } from "@/models/product-variants/variant-generation";
import { catalogPriceCentsSchema, catalogPriceInSolesSchema } from "@/models/products/price-schemas";
import type { ProductVariant } from "@/server/db/schema";

export const variantOptionsQuerySchema = z.object({
  warehouseId: z.uuid().optional(),
  selectedId: z.uuid().optional(),
  includeInactive: z.literal("true").optional(),
});

export const {
  cache: productVariantsSearchParamsCache,
  queryKeys: productVariantsQueryKeys,
} = createScopedTableSearch("variants", {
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
  isActive: parseAsStringEnum(["true", "false"]),
  costPriceCents: parseAsArrayOf(parseAsString).withDefault([]),
  salePriceCents: parseAsArrayOf(parseAsString).withDefault([]),
  optionValueIds: parseAsArrayOf(parseAsString).withDefault([]),
  createdAt: parseAsArrayOf(parseAsString).withDefault([]),
  filters: getFiltersStateParser().withDefault([]),
  joinOperator: parseAsStringEnum(["and", "or"]).withDefault("and"),
});

export const createProductVariantSchema = z.object({
  sku: z.string().trim().min(1, { error: "SKU es requerido" }).meta({
    description: "SKU del producto",
  }),

  name: z.string().trim().min(1, { error: "Nombre es requerido" }).meta({
    description: "Nombre del producto",
  }),

  costPriceCents: catalogPriceCentsSchema
    .meta({
      description: "Precio de costo del producto",
    }),

  salePriceCents: catalogPriceCentsSchema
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

export const updateProductVariantSchema = createProductVariantSchema.extend({
  expectedUpdatedAt: z.iso.datetime({ precision: 3 }).optional(),
});

export const productVariantFormSchema = createProductVariantSchema
  .omit({ costPriceCents: true, salePriceCents: true })
  .extend({
    costPrice: catalogPriceInSolesSchema,
    salePrice: catalogPriceInSolesSchema,
  })
  .transform(({ costPrice, salePrice, ...values }) => ({
    ...values,
    costPriceCents: costPrice,
    salePriceCents: salePrice,
  }));

export type ProductVariantFormValues = z.input<typeof productVariantFormSchema>;

export const bulkCreateProductVariantsSchema = z.object({
  onlyMissingCombinations: z.literal(true).optional(),
  variants: z.array(createProductVariantSchema)
    .min(1)
    .max(MAX_GENERATED_VARIANTS, `Puedes generar hasta ${MAX_GENERATED_VARIANTS} variantes por solicitud.`)
    .meta({ description: "Lista de variantes a crear" }),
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
