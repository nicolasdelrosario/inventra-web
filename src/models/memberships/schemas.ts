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
import { createUserSchema, updateUserSchema } from "@/models/users/schemas";
import { type User } from "@/server/db/schema";

export const membersSearchParamsCache = createSearchParamsCache({
  filterFlag: parseAsStringEnum(
    flagConfig.featureFlags.map((flag) => flag.value)
  ),
  page: parseAsInteger.withDefault(1),
  perPage: parseAsInteger.withDefault(10),
  sort: getSortingStateParser<User>().withDefault([
    { id: "createdAt", desc: true },
  ]),
  name: parseAsString.withDefault(""),
  paternalLastName: parseAsString.withDefault(""),
  maternalLastName: parseAsString.withDefault(""),
  email: parseAsString.withDefault(""),
  role: parseAsStringEnum(Object.values(UserRole)),
  createdAt: parseAsArrayOf(parseAsInteger).withDefault([]),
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

export const updateMemberSchema = updateUserSchema.extend({
  role: z.enum(UserRole, {
    error: "Rol inválido",
  }),
});

export type GetMembersSchema = Awaited<
  ReturnType<typeof membersSearchParamsCache.parse>
>;
export type CreateMemberSchema = z.infer<typeof createMemberSchema>;
export type UpdateMemberSchema = z.infer<typeof updateMemberSchema>;
