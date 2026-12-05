import {
  createSearchParamsCache,
  parseAsArrayOf,
  parseAsString,
  parseAsStringEnum,
} from "nuqs/server";

import { flagConfig } from "@/config/flag";
import { MovementReason, MovementType } from "@/core/constants";
import {
  getFiltersStateParser,
  getSortingStateParser,
  parseAsTablePage,
  parseAsTablePageSize,
} from "@/lib/parsers";
import { type Kardex } from "@/server/db/schema";

export const kardexDefaultSort = [{ id: "sequence" as const, desc: true }];

export const valuationIssueScopes = ["referencias", "costos-y-saldos"] as const;
export type ValuationIssueScope = (typeof valuationIssueScopes)[number];
export const parseValuationIssueScope = parseAsStringEnum<ValuationIssueScope>([...valuationIssueScopes]);

export const kardexSearchParamsCache = createSearchParamsCache({
  filterFlag: parseAsStringEnum(
    flagConfig.featureFlags.map((flag) => flag.value)
  ),

  page: parseAsTablePage,

  perPage: parseAsTablePageSize,

  sort: getSortingStateParser<Kardex>().withDefault(kardexDefaultSort),

  type: parseAsArrayOf(
    parseAsStringEnum(Object.values(MovementType))
  ).withDefault([]),

  reason: parseAsArrayOf(
    parseAsStringEnum(Object.values(MovementReason))
  ).withDefault([]),

  productId: parseAsArrayOf(parseAsString).withDefault([]),

  kardexProductId: parseAsString,
  stockId: parseAsString,

  variantId: parseAsArrayOf(parseAsString).withDefault([]),

  variantSku: parseAsString.withDefault(""),

  warehouseId: parseAsArrayOf(parseAsString).withDefault([]),

  lotId: parseAsArrayOf(parseAsString).withDefault([]),

  movementId: parseAsArrayOf(parseAsString).withDefault([]),

  movementReferenceNumber: parseAsString.withDefault(""),

  createdAt: parseAsArrayOf(parseAsString).withDefault([]),

  filters: getFiltersStateParser().withDefault([]),

  joinOperator: parseAsStringEnum(["and", "or"]).withDefault("and"),
});

export type GetKardexSchema = Awaited<
  ReturnType<typeof kardexSearchParamsCache.parse>
>;
