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
import { type UnitOfMeasure } from "@/server/db/schema";

export const unitsOfMeasureSearchParamsCache = createSearchParamsCache({
  filterFlag: parseAsStringEnum(
    flagConfig.featureFlags.map((flag) => flag.value)
  ),
  page: parseAsTablePage,
  perPage: parseAsTablePageSize,
  sort: getSortingStateParser<UnitOfMeasure>().withDefault([
    { id: "createdAt", desc: true },
  ]),
  name: parseAsString.withDefault(""),
  symbol: parseAsString.withDefault(""),
  createdAt: parseAsArrayOf(parseAsInteger).withDefault([]),
  isActive: parseAsStringEnum(["true", "false"]).withDefault("true"),
  // advanced filter
  filters: getFiltersStateParser().withDefault([]),
  joinOperator: parseAsStringEnum(["and", "or"]).withDefault("and"),
});

export const createUnitOfMeasureSchema = z.object({
  name: z
    .string()
    .min(1, { error: "Nombre es requerido" })
    .trim()
    .meta({ description: "Nombre de la unidad de medida" }),

  symbol: z
    .string()
    .min(1, { error: "Abreviación es requerida" })
    .trim()
    .meta({ description: "Abreviación de la unidad de medida" }),

  isActive: z.boolean().meta({
    description: "Estado de la unidad de medida",
  }),
});

export const updateUnitOfMeasureSchema = z.object({
  name: z
    .string()
    .min(1, { error: "Nombre es requerido" })
    .trim()
    .meta({ description: "Nombre de la unidad de medida" }),

  symbol: z
    .string()
    .min(1, { error: "Abreviación es requerida" })
    .trim()
    .meta({ description: "Abreviación de la unidad de medida" }),

  isActive: z.boolean().meta({
    description: "Estado de la unidad de medida",
  }),
});

export type GetUnitsOfMeasureSchema = Awaited<
  ReturnType<typeof unitsOfMeasureSearchParamsCache.parse>
>;

export type CreateUnitOfMeasureSchema = z.infer<
  typeof createUnitOfMeasureSchema
>;

export type UpdateUnitOfMeasureSchema = z.infer<
  typeof updateUnitOfMeasureSchema
>;
