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
import { productCustomFieldValuesSchema } from "@/models/custom-fields/schemas";
import { type Product } from "@/server/db/schema";

const maxInteger = 2_147_483_647;
const stockThresholdSchema = z.number().int().min(0).max(maxInteger);
const priceCentsSchema = z.number().int().positive().max(maxInteger);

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
  createdAt: parseAsArrayOf(parseAsInteger).withDefault([]),
  isActive: parseAsStringEnum(["true", "false"]).withDefault("true"),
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
  name: z.string().min(1, { error: "Nombre es requerido" }).trim().meta({
    description: "Nombre del producto",
  }),

  description: z
    .string()
    .nullable()
    .optional()
    .meta({ description: "Descripción de la categoría" }),

  sku: z.string().min(1, { error: "SKU es requerido" }).trim().meta({
    description: "SKU del producto",
  }),

  barcode: z
    .string()
    .min(1, { error: "Código de barras es requerido" })
    .trim()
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

  costPriceCents: priceCentsSchema
    .meta({
      description: "Precio de costo del producto",
    }),

  salePriceCents: priceCentsSchema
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

export const updateProductSchema = z.object({
  customFieldValues: productCustomFieldValuesSchema.optional(),
  name: z.string().min(1, { error: "Nombre es requerido" }).trim().meta({
    description: "Nombre del producto",
  }),

  description: z
    .string()
    .nullable()
    .optional()
    .meta({ description: "Descripción de la categoría" }),

  sku: z.string().min(1, { error: "SKU es requerido" }).trim().meta({
    description: "SKU del producto",
  }),

  barcode: z
    .string()
    .min(1, { error: "Código de barras es requerido" })
    .trim()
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

  minStock: stockThresholdSchema.meta({
    description: "Stock mínimo del producto",
  }),

  maxStock: stockThresholdSchema.positive().meta({
    description: "Stock máximo del producto",
  }),

  costPriceCents: priceCentsSchema
    .meta({
      description: "Precio de costo del producto",
    }),

  salePriceCents: priceCentsSchema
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

export type GetProductsSchema = Awaited<
  ReturnType<typeof productsSearchParamsCache.parse>
>;
export type CreateProductSchema = z.infer<typeof createProductSchema>;
export type UpdateProductSchema = z.infer<typeof updateProductSchema>;
