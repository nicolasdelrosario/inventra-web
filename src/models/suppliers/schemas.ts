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
  createdAt: parseAsArrayOf(parseAsInteger).withDefault([]),
  isActive: parseAsStringEnum(["true", "false"]).withDefault("true"),
  // advanced filter
  filters: getFiltersStateParser().withDefault([]),
  joinOperator: parseAsStringEnum(["and", "or"]).withDefault("and"),
});

export const createSupplierSchema = z.object({
  name: z.string().min(1, { error: "Nombre es requerido" }).trim().meta({
    description: "Nombre del proveedor",
  }),

  contact: z
    .string()
    .min(1, { error: "Contacto es requerido" })
    .trim()
    .nullable()
    .optional()
    .meta({
      description: "Persona de contacto",
    }),

  email: z.email({ error: "Email inválido" }).nullable().optional().meta({
    description: "Correo electrónico",
  }),

  phone: z
    .string()
    .regex(/^\d+$/, { error: "Teléfono inválido" })
    .nullable()
    .optional()
    .meta({
      description: "Teléfono",
    }),

  ruc: z
    .string()
    .length(11, { error: "RUC inválido" })
    .regex(/^\d+$/, { error: "RUC inválido" })
    .nullable()
    .optional()
    .meta({ description: "RUC de la empresa" }),

  address: z.string().nullable().optional().meta({
    description: "Dirección",
  }),

  notes: z.string().nullable().optional().meta({
    description: "Notas",
  }),

  isActive: z.boolean().meta({
    description: "Estado del proveedor",
  }),
});

export const updateSupplierSchema = z.object({
  name: z.string().min(1, { error: "Nombre es requerido" }).trim().meta({
    description: "Nombre del proveedor",
  }),

  contact: z
    .string()
    .min(1, { error: "Contacto es requerido" })
    .trim()
    .nullable()
    .optional()
    .meta({
      description: "Persona de contacto",
    }),

  email: z.email({ error: "Email inválido" }).nullable().optional().meta({
    description: "Correo electrónico",
  }),

  phone: z
    .string()
    .regex(/^\d+$/, { error: "Teléfono inválido" })
    .nullable()
    .optional()
    .meta({
      description: "Teléfono",
    }),

  ruc: z
    .string()
    .length(11, { error: "RUC inválido" })
    .regex(/^\d+$/, { error: "RUC inválido" })
    .nullable()
    .optional()
    .meta({ description: "RUC de la empresa" }),

  address: z.string().nullable().optional().meta({
    description: "Dirección",
  }),

  notes: z.string().nullable().optional().meta({
    description: "Notas",
  }),

  isActive: z.boolean().meta({
    description: "Estado del proveedor",
  }),
});

export type GetSuppliersSchema = Awaited<
  ReturnType<typeof suppliersSearchParamsCache.parse>
>;
export type CreateSupplierSchema = z.infer<typeof createSupplierSchema>;
export type UpdateSupplierSchema = z.infer<typeof updateSupplierSchema>;
