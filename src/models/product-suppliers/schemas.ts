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
import { type ProductSupplier } from "@/server/db/schema";

export const productSuppliersSearchParamsCache = createSearchParamsCache({
  filterFlag: parseAsStringEnum(
    flagConfig.featureFlags.map((flag) => flag.value)
  ),
  page: parseAsTablePage,
  perPage: parseAsTablePageSize,
  sort: getSortingStateParser<ProductSupplier>().withDefault([
    { id: "createdAt", desc: true },
  ]),
  supplierId: parseAsString.withDefault(""),
  supplierSku: parseAsString.withDefault(""),
  leadTimeDays: parseAsString.withDefault(""),
  lastPriceCents: parseAsString.withDefault(""),
  createdAt: parseAsArrayOf(parseAsInteger).withDefault([]),
  filters: getFiltersStateParser().withDefault([]),
  joinOperator: parseAsStringEnum(["and", "or"]).withDefault("and"),
});

export const createProductSupplierSchema = z.object({
  supplierId: z
    .uuid({ error: "Proveedor inválido" })
    .meta({ description: "ID del proveedor" }),

  supplierSku: z
    .string()
    .trim()
    .nullable()
    .optional()
    .meta({ description: "Sku del proveedor" }),

  leadTimeDays: z
    .number()
    .int()
    .nonnegative()
    .nullable()
    .optional()
    .meta({ description: "Tiempo de entrega en días" }),

  lastPriceCents: z
    .number()
    .int()
    .nonnegative()
    .nullable()
    .optional()
    .meta({ description: "Último precio" }),
});

export const updateProductSupplierSchema = z.object({
  supplierId: z.uuid().meta({ description: "ID del proveedor" }),

  supplierSku: z
    .string()
    .trim()
    .nullable()
    .optional()
    .meta({ description: "Sku del proveedor" }),

  leadTimeDays: z
    .number()
    .int()
    .nonnegative()
    .nullable()
    .optional()
    .meta({ description: "Tiempo de entrega en días" }),

  lastPriceCents: z
    .number()
    .nonnegative()
    .nullable()
    .optional()
    .meta({ description: "Último precio" }),
});

export type GetProductSuppliersSchema = Awaited<
  ReturnType<typeof productSuppliersSearchParamsCache.parse>
>;

export type CreateProductSupplierSchema = z.infer<
  typeof createProductSupplierSchema
>;
export type UpdateProductSupplierSchema = z.infer<
  typeof updateProductSupplierSchema
>;
