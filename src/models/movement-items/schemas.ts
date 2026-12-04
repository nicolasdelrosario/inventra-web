import {
  createSearchParamsCache,
  parseAsArrayOf,
  parseAsInteger,
  parseAsString,
  parseAsStringEnum,
} from "nuqs/server";
import * as z from "zod";

import { flagConfig } from "@/config/flag";
import { solesToCents } from "@/lib/money";
import {
  getFiltersStateParser,
  getSortingStateParser,
  parseAsTablePage,
  parseAsTablePageSize,
} from "@/lib/parsers";
import { type MovementItem } from "@/server/db/schema";

export const movementItemsSearchParamsCache = createSearchParamsCache({
  filterFlag: parseAsStringEnum(
    flagConfig.featureFlags.map((flag) => flag.value)
  ),
  page: parseAsTablePage,
  perPage: parseAsTablePageSize,
  sort: getSortingStateParser<MovementItem>().withDefault([
    { id: "createdAt", desc: true },
  ]),

  createdAt: parseAsArrayOf(parseAsInteger).withDefault([]),

  productId: parseAsArrayOf(parseAsString).withDefault([]),
  variantId: parseAsArrayOf(parseAsString).withDefault([]),
  lotId: parseAsArrayOf(parseAsString).withDefault([]),

  filters: getFiltersStateParser().withDefault([]),
  joinOperator: parseAsStringEnum(["and", "or"]).withDefault("and"),
});

export type GetMovementItemsSchema = Awaited<
  ReturnType<typeof movementItemsSearchParamsCache.parse>
>;

export const movementItemSchema = z.object({
  productId: z.uuid(),
  variantId: z.uuid({ error: "Selecciona una variante válida." }),
  lotId: z.uuid().nullable().optional(),
  quantity: z.number().int().max(2147483647).positive(),
  unitCostCents: z.number()
    .nonnegative()
    .refine((value) => solesToCents(value) <= 2_147_483_647, {
      error: "El costo unitario máximo es S/ 21 474 836.47.",
    })
    .nullable()
    .optional(),
});
