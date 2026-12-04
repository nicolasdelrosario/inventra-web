import {
  createSearchParamsCache,
  parseAsArrayOf,
  parseAsString,
  parseAsStringEnum,
} from "nuqs/server";
import * as z from "zod";

import { flagConfig } from "@/config/flag";
import { UserRole } from "@/core/constants";
import {
  getFiltersStateParser,
  getSortingStateParser,
  parseAsTablePage,
  parseAsTablePageSize,
} from "@/lib/parsers";
import { createUserSchema } from "@/models/users/schemas";
import { type User } from "@/server/db/schema";

export const membersSearchParamsCache = createSearchParamsCache({
  filterFlag: parseAsStringEnum(
    flagConfig.featureFlags.map((flag) => flag.value)
  ),
  page: parseAsTablePage,
  perPage: parseAsTablePageSize,
  sort: getSortingStateParser<User>().withDefault([
    { id: "createdAt", desc: true },
  ]),
  name: parseAsString.withDefault(""),
  paternalLastName: parseAsString.withDefault(""),
  maternalLastName: parseAsString.withDefault(""),
  email: parseAsString.withDefault(""),
  role: parseAsStringEnum(Object.values(UserRole)),
  createdAt: parseAsArrayOf(parseAsString).withDefault([]),
  joinedAt: parseAsArrayOf(parseAsString).withDefault([]),
  isActive: parseAsStringEnum(["true", "false"]).withDefault("true"),
  // advanced filter
  filters: getFiltersStateParser().withDefault([]),
  joinOperator: parseAsStringEnum(["and", "or"]).withDefault("and"),
});

export const createMemberSchema = createUserSchema.extend({
  role: z.enum(UserRole, {
    error: "Rol inválido",
  }),
});

export const updateMemberSchema = z
  .object({
    role: z.enum(UserRole).optional(),
    isActive: z.boolean().optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    error: "Debe indicar un cambio de rol o estado",
  });

export type GetMembersSchema = Awaited<
  ReturnType<typeof membersSearchParamsCache.parse>
>;
export type CreateMemberSchema = z.infer<typeof createMemberSchema>;
export type UpdateMemberSchema = z.infer<typeof updateMemberSchema>;
