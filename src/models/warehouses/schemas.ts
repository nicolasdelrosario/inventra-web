import {
  createSearchParamsCache,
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
  createdAt: parseAsArrayOf(parseAsString).withDefault([]),
  isActive: parseAsStringEnum(["true", "false"]),
  responsibleUserId: parseAsArrayOf(parseAsString).withDefault([]),
  // advanced filters
  filters: getFiltersStateParser().withDefault([]),
  joinOperator: parseAsStringEnum(["and", "or"]).withDefault("and"),
});

const optionalLocationText = z.preprocess(
  (value: string | null | undefined) => typeof value === "string" ? value.trim() || null : value,
  z.string().nullable().optional()
);

export const createWarehouseSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, { error: "Ingresa el nombre del almacén." })
    .meta({ description: "Nombre del almacén" }),

  address: optionalLocationText.meta({ description: "Dirección del almacén" }),
  district: optionalLocationText.meta({ description: "Distrito" }),
  province: optionalLocationText.meta({ description: "Provincia" }),
  department: optionalLocationText.meta({ description: "Departamento" }),
  country: optionalLocationText.meta({ description: "País" }),

  responsibleUserId: z
    .uuid()
    .nullable()
    .optional()
    .meta({ description: "ID del usuario responsable" }),

  isActive: z.boolean().meta({ description: "Estado del almacén" }),
});

export const updateWarehouseSchema = createWarehouseSchema;

export type GetWarehousesSchema = Awaited<
  ReturnType<typeof warehousesSearchParamsCache.parse>
>;
export type CreateWarehouseSchema = z.infer<typeof createWarehouseSchema>;
export type UpdateWarehouseSchema = z.infer<typeof updateWarehouseSchema>;
