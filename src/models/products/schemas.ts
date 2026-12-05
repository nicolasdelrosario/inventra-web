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
import { productCustomFieldValuesSchema } from "@/models/custom-fields/schemas";
import { catalogPriceCentsSchema, catalogPriceInSolesSchema } from "@/models/products/price-schemas";
import { type Product } from "@/server/db/schema";

const maxInteger = 2_147_483_647;
const stockThresholdSchema = z.number().int().min(0).max(maxInteger);

export const productOptionsQuerySchema = z.object({
  id: z.uuid().optional(),
  warehouseId: z.uuid().optional(),
  includeInactive: z.literal("true").optional(),
  matchVariantSku: z.literal("true").optional(),
  q: z.string().trim().max(200).refine((term) => !term.includes("\0")).optional(),
});
export type ProductOptionsQuery = z.infer<typeof productOptionsQuerySchema>;

export const productsSearchParamsCache = createSearchParamsCache({
  filterFlag: parseAsStringEnum(
    flagConfig.featureFlags.map((flag) => flag.value)
  ),
  page: parseAsTablePage,
  perPage: parseAsTablePageSize,
  sort: getSortingStateParser<Product>().withDefault([
    {
      id: "createdAt",
      desc: true,
    },
  ]),
  name: parseAsString.withDefault(""),
  description: parseAsString.withDefault(""),
  sku: parseAsString.withDefault(""),
  hasVariants: parseAsStringEnum(["true", "false"]),
  hasLots: parseAsStringEnum(["true", "false"]),
  createdAt: parseAsArrayOf(parseAsString).withDefault([]),
  isActive: parseAsStringEnum(["true", "false"]),
  costPriceCents: parseAsArrayOf(parseAsString).withDefault([]),
  salePriceCents: parseAsArrayOf(parseAsString).withDefault([]),
  // advanced filters
  categoryId: parseAsArrayOf(parseAsString).withDefault([]),
  unitOfMeasureId: parseAsArrayOf(parseAsString).withDefault([]),
  tagIds: parseAsArrayOf(parseAsString).withDefault([]),
  filters: getFiltersStateParser().withDefault([]),
  joinOperator: parseAsStringEnum(["and", "or"]).withDefault("and"),
});

export const createProductSchema = z.object({
  customFieldValues: productCustomFieldValuesSchema.optional(),
  name: z.string().trim().min(1, { error: "Nombre es requerido" }).meta({
    description: "Nombre del producto",
  }),

  description: z
    .string()
    .nullable()
    .optional()
    .meta({ description: "Descripción de la categoría" }),

  sku: z.string().trim().min(1, { error: "SKU es requerido" }).meta({
    description: "SKU del producto",
  }),

  barcode: z
    .string()
    .trim()
    .transform((value) => value || null)
    .nullable()
    .optional()
    .meta({
      description: "Código de barras del producto",
    }),

  categoryId: z.uuid().nullable().optional().meta({
    description: "ID de la categoría",
  }),

  unitOfMeasureId: z.uuid().nullable().optional().meta({
    description: "ID de la unidad de medida",
  }),

  hasVariants: z.boolean().meta({
    description: "Indica si el producto tiene variantes",
  }),

  hasLots: z.boolean().meta({
    description: "Indica si el producto tiene lote",
  }),

  minStock: stockThresholdSchema
    .meta({
      description: "Stock mínimo del producto",
    }),

  maxStock: stockThresholdSchema
    .positive({ error: "Stock máximo debe ser mayor a 0" })
    .meta({
      description: "Stock máximo del producto",
    }),

  costPriceCents: catalogPriceCentsSchema
    .meta({
      description: "Precio de costo del producto",
    }),

  salePriceCents: catalogPriceCentsSchema
    .meta({
      description: "Precio de venta del producto",
    }),

  imageUrl: z.url().nullable().optional().meta({
    description: "URL de la imagen del producto",
  }),

  tagIds: z
    .array(z.uuid())
    .nullable()
    .optional()
    .meta({ description: "IDs de las etiquetas asociadas" }),

  isActive: z.boolean().meta({
    description: "Estado del producto",
  }),
});

export const updateProductSchema = createProductSchema;

export const productFormSchema = createProductSchema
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

export type ProductFormValues = z.input<typeof productFormSchema>;

export type GetProductsSchema = Awaited<
  ReturnType<typeof productsSearchParamsCache.parse>
>;
export type CreateProductSchema = z.infer<typeof createProductSchema>;
export type UpdateProductSchema = z.infer<typeof updateProductSchema>;
