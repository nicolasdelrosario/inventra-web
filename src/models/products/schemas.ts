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
import { productCustomFieldValuesSchema } from "@/models/custom-fields/schemas";
import { type Product } from "@/server/db/schema";

export const productsSearchParamsCache = createSearchParamsCache({
  filterFlag: parseAsStringEnum(
    flagConfig.featureFlags.map((flag) => flag.value)
  ),
  page: parseAsInteger.withDefault(1),
  perPage: parseAsInteger.withDefault(10),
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

  minStock: z
    .number()
    .nonnegative({ error: "Stock mínimo debe ser mayor o igual a 0" })
    .meta({
      description: "Stock mínimo del producto",
    }),

  maxStock: z
    .number()
    .nonnegative({ error: "Stock máximo debe ser mayor o igual a 0" })
    .positive({ error: "Stock máximo debe ser mayor a 0" })
    .meta({
      description: "Stock máximo del producto",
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

  minStock: z.number().meta({
    description: "Stock mínimo del producto",
  }),

  maxStock: z.number().meta({
    description: "Stock máximo del producto",
  }),

  costPriceCents: z
    .number()
    .positive({ error: "Precio de costo debe ser mayor a 0" })
    .meta({
      description: "Precio de costo del producto",
    }),

  salePriceCents: z
    .number()
    .positive({ error: "Precio de venta debe ser mayor a 0" })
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
