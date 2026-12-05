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
import { type Supplier } from "@/server/db/schema";

export const suppliersSearchParamsCache = createSearchParamsCache({
  filterFlag: parseAsStringEnum(
    flagConfig.featureFlags.map((flag) => flag.value)
  ),
  page: parseAsTablePage,
  perPage: parseAsTablePageSize,
  sort: getSortingStateParser<Supplier>().withDefault([
    { id: "createdAt", desc: true },
  ]),
  name: parseAsString.withDefault(""),
  contact: parseAsString.withDefault(""),
  ruc: parseAsString.withDefault(""),
  email: parseAsString.withDefault(""),
  phone: parseAsString.withDefault(""),
  address: parseAsString.withDefault(""),
  createdAt: parseAsArrayOf(parseAsString).withDefault([]),
  isActive: parseAsStringEnum(["true", "false"]),
  // advanced filter
  filters: getFiltersStateParser().withDefault([]),
  joinOperator: parseAsStringEnum(["and", "or"]).withDefault("and"),
});

function normalizeOptionalText(value: string | null | undefined) {
  return typeof value === "string" ? value.trim() || null : value;
}

const optionalText = z.preprocess(normalizeOptionalText, z.string().nullable().optional());

export const createSupplierSchema = z.object({
  name: z.string().trim().min(1, { error: "Ingresa el nombre del proveedor." }).meta({
    description: "Nombre del proveedor",
  }),

  contact: optionalText.meta({ description: "Persona de contacto" }),

  email: z.preprocess(
    normalizeOptionalText,
    z.email({ error: "Ingresa un correo electrónico válido." }).nullable().optional()
  ).meta({ description: "Correo electrónico" }),

  phone: z.preprocess(
    normalizeOptionalText,
    z.string().regex(/^\d+$/, { error: "Ingresa solo dígitos en el teléfono." }).nullable().optional()
  ).meta({ description: "Teléfono" }),

  ruc: z.preprocess(
    normalizeOptionalText,
    z.string().regex(/^\d{11}$/, { error: "El RUC debe tener 11 dígitos." }).nullable().optional()
  ).meta({ description: "RUC de la empresa" }),

  address: optionalText.meta({ description: "Dirección" }),
  notes: optionalText.meta({ description: "Notas" }),

  isActive: z.boolean().meta({
    description: "Estado del proveedor",
  }),
});

export const updateSupplierSchema = createSupplierSchema;

export type GetSuppliersSchema = Awaited<
  ReturnType<typeof suppliersSearchParamsCache.parse>
>;
export type CreateSupplierSchema = z.infer<typeof createSupplierSchema>;
export type UpdateSupplierSchema = z.infer<typeof updateSupplierSchema>;
