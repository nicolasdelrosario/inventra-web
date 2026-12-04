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
import { type Category } from "@/server/db/schema";

export const categoriesSearchParamsCache = createSearchParamsCache({
  filterFlag: parseAsStringEnum(
    flagConfig.featureFlags.map((flag) => flag.value)
  ),
  page: parseAsTablePage,
  perPage: parseAsTablePageSize,
  sort: getSortingStateParser<Category>().withDefault([
    { id: "createdAt", desc: true },
  ]),
  name: parseAsString.withDefault(""),
  description: parseAsString.withDefault(""),
  parentName: parseAsString.withDefault(""),
  createdAt: parseAsArrayOf(parseAsInteger).withDefault([]),
  isActive: parseAsStringEnum(["true", "false"]).withDefault("true"),
  parentId: parseAsString.withDefault(""),
  // advanced filter
  tagIds: parseAsArrayOf(parseAsString).withDefault([]),
  filters: getFiltersStateParser().withDefault([]),
  joinOperator: parseAsStringEnum(["and", "or"]).withDefault("and"),
});

export const createCategorySchema = z.object({
  name: z
    .string()
    .min(1, { error: "Nombre es requerido" })
    .trim()
    .meta({ description: "Nombre de la categoría" }),

  description: z
    .string()
    .nullable()
    .optional()
    .meta({ description: "Descripción de la categoría" }),

  parentId: z
    .uuid()
    .nullable()
    .optional()
    .meta({ description: "Categoría padre" }),

  tagIds: z
    .array(z.uuid())
    .nullable()
    .optional()
    .meta({ description: "IDs de las etiquetas asociadas" }),

  isActive: z.boolean().meta({ description: "Estado de la categoría" }),
});

export const updateCategorySchema = z.object({
  name: z
    .string()
    .min(1, { error: "Nombre es requerido" })
    .trim()
    .meta({ description: "Nombre de la categoría" }),

  description: z
    .string()
    .nullable()
    .optional()
    .meta({ description: "Descripción de la categoría" }),

  parentId: z
    .uuid()
    .nullable()
    .optional()
    .meta({ description: "Categoría padre" }),

  tagIds: z
    .array(z.uuid())
    .nullable()
    .optional()
    .meta({ description: "IDs de las etiquetas asociadas" }),

  isActive: z.boolean().meta({ description: "Estado de la categoría" }),
});

export type GetCategoriesSchema = Awaited<
  ReturnType<typeof categoriesSearchParamsCache.parse>
>;
export type CreateCategorySchema = z.infer<typeof createCategorySchema>;
export type UpdateCategorySchema = z.infer<typeof updateCategorySchema>;
