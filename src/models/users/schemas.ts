import {
  createSearchParamsCache,
  parseAsArrayOf,
  parseAsInteger,
  parseAsString,
  parseAsStringEnum,
} from "nuqs/server";
import * as z from "zod";

import { flagConfig } from "@/config/flag";
import { UserRole } from "@/core/constants";
import { getFiltersStateParser, getSortingStateParser } from "@/lib/parsers";
import { type User } from "@/server/db/schema";

export const searchParamsCache = createSearchParamsCache({
  filterFlag: parseAsStringEnum(
    flagConfig.featureFlags.map((flag) => flag.value)
  ),
  page: parseAsInteger.withDefault(1),
  perPage: parseAsInteger.withDefault(10),
  sort: getSortingStateParser<User>().withDefault([
    { id: "createdAt", desc: true },
  ]),
  title: parseAsString.withDefault(""),
  // status: parseAsArrayOf(
  //   parseAsStringEnum(users.status.enumValues),
  // ).withDefault([]),
  // priority: parseAsArrayOf(
  //   parseAsStringEnum(users.priority.enumValues),
  // ).withDefault([]),
  estimatedHours: parseAsArrayOf(parseAsInteger).withDefault([]),
  createdAt: parseAsArrayOf(parseAsInteger).withDefault([]),
  // advanced filter
  filters: getFiltersStateParser().withDefault([]),
  joinOperator: parseAsStringEnum(["and", "or"]).withDefault("and"),
});

export const createUserSchema = z.object({
  name: z
    .string()
    .min(2, { error: "Nombre muy corto" })
    .trim()
    .meta({ description: "Nombre del usuario" }),
  paternalLastName: z
    .string()
    .min(2, { error: "Apellido paterno muy corto" })
    .trim()
    .meta({ description: "Apellido paterno del usuario" }),
  maternalLastName: z
    .string()
    .min(2, { error: "Apellido materno muy corto" })
    .trim()
    .meta({ description: "Apellido materno del usuario" }),
  avatar: z
    .url({ error: "URL inválida" })
    .nullable()
    .meta({ description: "URL de la imagen del usuario" }),
  email: z
    .email({ error: "Email inválido" })
    .meta({ description: "Email del usuario" }),
  password: z
    .string()
    .min(8, { error: "Contraseña muy corta" })
    .meta({ description: "Contraseña del usuario" }),
  isActive: z
    .boolean()
    .meta({ description: "Indica si el usuario está activo" }),

  role: z.enum(UserRole),
});

export const updateUserSchema = z.object({
  name: z
    .string()
    .min(2, { error: "Nombre muy corto" })
    .trim()
    .meta({ description: "Nombre del usuario" }),
  paternalLastName: z
    .string()
    .min(2, { error: "Apellido paterno muy corto" })
    .trim()
    .meta({ description: "Apellido paterno del usuario" }),
  maternalLastName: z
    .string()
    .min(2, { error: "Apellido materno muy corto" })
    .trim()
    .meta({ description: "Apellido materno del usuario" }),
  avatar: z
    .url({ error: "URL inválida" })
    .nullable()
    .meta({ description: "URL de la imagen del usuario" }),
  email: z
    .email({ error: "Email inválido" })
    .meta({ description: "Email del usuario" }),
  password: z
    .string()
    .min(8, { error: "Contraseña muy corta" })
    .meta({ description: "Contraseña del usuario" }),
});

export type GetUsersSchema = Awaited<
  ReturnType<typeof searchParamsCache.parse>
>;
export type CreateUserSchema = z.infer<typeof createUserSchema>;
export type UpdateUserSchema = z.infer<typeof updateUserSchema>;
