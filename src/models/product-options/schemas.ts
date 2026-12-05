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

const optionValuesSchema = z.array(z.string().trim())
  .min(1, { error: "Agrega al menos un valor" })
  .refine((values) => new Set(values).size === values.length, { error: "Cada valor debe ser distinto" });

export const createProductOptionSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, { error: "Escribe el nombre de la opción" })
    .meta({ description: "Nombre de la opción" }),

  values: optionValuesSchema
    .refine((values) => values.every(Boolean), { error: "Escribe un valor con contenido" })
    .meta({ description: "Valores de la opción" }),
});

export const updateProductOptionSchema = createProductOptionSchema.extend({
  values: optionValuesSchema.meta({ description: "Valores de la opción. Un valor vacío solo puede conservarse si ya existe." }),
  expectedUpdatedAt: z.iso.datetime({ precision: 3 }).optional(),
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
