import {
  createSearchParamsCache,
  parseAsArrayOf,
  parseAsString,
  parseAsStringEnum,
} from "nuqs/server";
import * as z from "zod";

import { flagConfig } from "@/config/flag";
import { DEFAULT_LOCALE, MAX_INVENTORY_QUANTITY } from "@/core/constants";
import {
  getFiltersStateParser,
  getSortingStateParser,
  parseAsTablePage,
  parseAsTablePageSize,
} from "@/lib/parsers";
import { productCustomFieldValuesSchema } from "@/models/custom-fields/schemas";
import { catalogPriceCentsSchema, catalogPriceInSolesSchema } from "@/models/products/price-schemas";
import { type Product } from "@/server/db/schema";

const stockThresholdSchema = z.number({ error: "Ingresa una cantidad válida." })
  .int({ error: "Ingresa unidades enteras." })
  .min(0, { error: "La cantidad no puede ser negativa." })
  .max(MAX_INVENTORY_QUANTITY, {
    error: `La cantidad no puede superar ${MAX_INVENTORY_QUANTITY.toLocaleString(DEFAULT_LOCALE)} unidades.`,
  });

function hasValidStockRange({ minStock, maxStock }: { minStock: number; maxStock: number }) {
  return maxStock === 0 || maxStock >= minStock;
}

const stockRangeError = {
  path: ["maxStock"],
  error: "El stock máximo debe ser igual o mayor que el mínimo.",
};

export const productOptionsQuerySchema = z.object({
  id: z.uuid().optional(),
  hasLots: z.literal("true").optional(),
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

const productFieldsSchema = z.object({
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
      description: "Stock mínimo global del producto. Cero desactiva la alerta de stock bajo.",
    }),

  maxStock: stockThresholdSchema
    .meta({
      description: "Stock máximo de referencia. Cero indica que está sin configurar.",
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

export const createProductSchema = productFieldsSchema.refine(hasValidStockRange, stockRangeError);
export const updateProductSchema = createProductSchema.safeExtend({
  expectedUpdatedAt: z.iso.datetime({ precision: 3 }).optional(),
  expectedCustomFieldValues: productCustomFieldValuesSchema,
});

export const productFormSchema = productFieldsSchema
  .omit({ costPriceCents: true, salePriceCents: true })
  .extend({
    costPrice: catalogPriceInSolesSchema,
    salePrice: catalogPriceInSolesSchema,
  })
  .refine(hasValidStockRange, stockRangeError)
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
