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
import { type Warehouse } from "@/server/db/schema";

export const warehousesSearchParamsCache = createSearchParamsCache({
  filterFlag: parseAsStringEnum(
    flagConfig.featureFlags.map((flag) => flag.value)
  ),
  page: parseAsTablePage,
  perPage: parseAsTablePageSize,
  sort: getSortingStateParser<Warehouse>().withDefault([
    { id: "createdAt", desc: true },
  ]),
  name: parseAsString.withDefault(""),
  department: parseAsString.withDefault(""),
  province: parseAsString.withDefault(""),
  district: parseAsString.withDefault(""),
  createdAt: parseAsArrayOf(parseAsInteger).withDefault([]),
  isActive: parseAsStringEnum(["true", "false"]),
  responsibleUserId: parseAsArrayOf(parseAsString).withDefault([]),
  // advanced filters
  filters: getFiltersStateParser().withDefault([]),
  joinOperator: parseAsStringEnum(["and", "or"]).withDefault("and"),
});

export const createWarehouseSchema = z.object({
  name: z
    .string()
    .min(1, { error: "Nombre es requerido" })
    .trim()
    .meta({ description: "Nombre del almacén" }),

  address: z
    .string()
    .nullable()
    .optional()
    .meta({ description: "Dirección del almacén" }),

  district: z.string().nullable().optional().meta({ description: "Distrito" }),

  province: z.string().nullable().optional().meta({ description: "Provincia" }),

  department: z
    .string()
    .nullable()
    .optional()
    .meta({ description: "Departamento" }),

  country: z.string().nullable().optional().meta({ description: "País" }),

  responsibleUserId: z
    .uuid()
    .nullable()
    .optional()
    .meta({ description: "ID del usuario responsable" }),

  isActive: z.boolean().meta({ description: "Estado del almacén" }),
});

export const updateWarehouseSchema = z.object({
  name: z
    .string()
    .min(1, { error: "Nombre es requerido" })
    .trim()
    .meta({ description: "Nombre del almacén" }),

  address: z
    .string()
    .nullable()
    .optional()
    .meta({ description: "Dirección del almacén" }),

  district: z.string().nullable().optional().meta({ description: "Distrito" }),

  province: z.string().nullable().optional().meta({ description: "Provincia" }),

  department: z
    .string()
    .nullable()
    .optional()
    .meta({ description: "Departamento" }),

  country: z.string().nullable().optional().meta({ description: "País" }),

  responsibleUserId: z
    .uuid()
    .nullable()
    .optional()
    .meta({ description: "ID del usuario responsable" }),

  isActive: z.boolean().meta({ description: "Estado del almacén" }),
});

export type GetWarehousesSchema = Awaited<
  ReturnType<typeof warehousesSearchParamsCache.parse>
>;
export type CreateWarehouseSchema = z.infer<typeof createWarehouseSchema>;
export type UpdateWarehouseSchema = z.infer<typeof updateWarehouseSchema>;
