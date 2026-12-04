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
import { type ProductOption } from "@/server/db/schema";

export const {
  cache: productOptionsSearchParamsCache,
  queryKeys: productOptionsQueryKeys,
} = createScopedTableSearch("options", {
  filterFlag: parseAsStringEnum(
    flagConfig.featureFlags.map((flag) => flag.value)
  ),
  page: parseAsTablePage,
  perPage: parseAsTablePageSize,
  sort: getSortingStateParser<ProductOption>().withDefault([
    { id: "createdAt", desc: true },
  ]),
  name: parseAsString.withDefault(""),
  values: parseAsArrayOf(parseAsString).withDefault([]),
  createdAt: parseAsArrayOf(parseAsString).withDefault([]),
  filters: getFiltersStateParser().withDefault([]),
  joinOperator: parseAsStringEnum(["and", "or"]).withDefault("and"),
});

export const createProductOptionSchema = z.object({
  name: z
    .string()
    .min(1, { error: "Nombre es requerido" })
    .trim()
    .meta({ description: "Nombre de la opción" }),

  values: z
    .array(z.string().min(1).trim())
    .min(1, { error: "Agrega al menos un valor" })
    .meta({ description: "Valores de la opción" }),
});

export const updateProductOptionSchema = z.object({
  name: z
    .string()
    .min(1, { error: "Nombre es requerido" })
    .trim()
    .meta({ description: "Nombre de la opción" }),

  values: z
    .array(z.string().min(1).trim())
    .min(1, { error: "Agrega al menos un valor" })
    .meta({ description: "Valores de la opción" }),
});

export type GetProductOptionsSchema = Awaited<
  ReturnType<typeof productOptionsSearchParamsCache.parse>
>;
export type CreateProductOptionSchema = z.infer<
  typeof createProductOptionSchema
>;
export type UpdateProductOptionSchema = z.infer<
  typeof updateProductOptionSchema
>;
