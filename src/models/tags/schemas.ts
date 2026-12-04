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
  isActive: parseAsStringEnum(["true", "false"]).withDefault("true"),
  createdAt: parseAsArrayOf(parseAsInteger).withDefault([]),
  // advanced filter
  filters: getFiltersStateParser().withDefault([]),
  joinOperator: parseAsStringEnum(["and", "or"]).withDefault("and"),
});

export const createTagSchema = z.object({
  name: z.string().min(1, { error: "Nombre es requerido" }).trim().meta({
    description: "Nombre de la etiqueta",
  }),

  color: z.string().min(1, { error: "Color es requerido" }).trim().meta({
    description: "Color de la etiqueta",
  }),

  isActive: z.boolean().meta({
    description: "Estado de la etiqueta",
  }),
});

export const updateTagSchema = z.object({
  name: z.string().min(1, { error: "Nombre es requerido" }).trim().meta({
    description: "Nombre de la etiqueta",
  }),

  color: z.string().min(1, { error: "Color es requerido" }).trim().meta({
    description: "Color de la etiqueta",
  }),

  isActive: z.boolean().meta({
    description: "Estado de la etiqueta",
  }),
});

export type GetTagsSchema = Awaited<
  ReturnType<typeof tagsSearchParamsCache.parse>
>;
export type CreateTagSchema = z.infer<typeof createTagSchema>;
export type UpdateTagSchema = z.infer<typeof updateTagSchema>;
