import {
  createSearchParamsCache,
  parseAsArrayOf,
  parseAsString,
  parseAsStringEnum,
} from "nuqs/server";
import * as z from "zod";

import { flagConfig } from "@/config/flag";
import { colorOptions } from "@/lib/colors";
import {
  getFiltersStateParser,
  getSortingStateParser,
  parseAsTablePage,
  parseAsTablePageSize,
} from "@/lib/parsers";
import { type Tag } from "@/server/db/schema";

export const tagsSearchParamsCache = createSearchParamsCache({
  filterFlag: parseAsStringEnum(flagConfig.featureFlags.map((f) => f.value)),
  page: parseAsTablePage,
  perPage: parseAsTablePageSize,
  sort: getSortingStateParser<Tag>().withDefault([
    { id: "createdAt", desc: true },
  ]),
  name: parseAsString.withDefault(""),
  color: parseAsArrayOf(parseAsString).withDefault([]),
  isActive: parseAsStringEnum(["true", "false"]),
  createdAt: parseAsArrayOf(parseAsString).withDefault([]),
  // advanced filter
  filters: getFiltersStateParser().withDefault([]),
  joinOperator: parseAsStringEnum(["and", "or"]).withDefault("and"),
});

export const createTagSchema = z.object({
  name: z.string().trim().min(1, { error: "Ingresa el nombre de la etiqueta." }).meta({
    description: "Nombre de la etiqueta",
  }),

  color: z.string().trim().refine(
    (value) => colorOptions.some(({ value: color }) => color === value),
    "Selecciona un color de la paleta."
  ).meta({
    description: "Color de la etiqueta",
  }),

  isActive: z.boolean().meta({
    description: "Estado de la etiqueta",
  }),
});

export const updateTagSchema = createTagSchema.extend({
  color: z.string().meta({ description: "Color de la paleta o color guardado de la etiqueta" }),
});

export type GetTagsSchema = Awaited<
  ReturnType<typeof tagsSearchParamsCache.parse>
>;
export type CreateTagSchema = z.infer<typeof createTagSchema>;
export type UpdateTagSchema = z.infer<typeof updateTagSchema>;
