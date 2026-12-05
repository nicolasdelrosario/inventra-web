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
import { lotDateOrderError } from "@/models/lots/calendar";
import { type Lot } from "@/server/db/schema";

export const lotsSearchParamsCache = createSearchParamsCache({
  filterFlag: parseAsStringEnum(
    flagConfig.featureFlags.map((flag) => flag.value)
  ),
  page: parseAsTablePage,
  perPage: parseAsTablePageSize,
  sort: getSortingStateParser<Lot>().withDefault([
    {
      id: "createdAt",
      desc: true,
    },
  ]),
  lotId: parseAsString,
  stockId: parseAsString,
  lotNumber: parseAsString.withDefault(""),
  manufactureDate: parseAsArrayOf(parseAsString).withDefault([]),
  expirationDate: parseAsArrayOf(parseAsString).withDefault([]),
  createdAt: parseAsArrayOf(parseAsString).withDefault([]),
  initialQuantity: parseAsArrayOf(parseAsString).withDefault([]),
  currentQuantity: parseAsArrayOf(parseAsString).withDefault([]),
  // advanced filters
  productId: parseAsArrayOf(parseAsString).withDefault([]),
  variantId: parseAsArrayOf(parseAsString).withDefault([]),
  warehouseId: parseAsArrayOf(parseAsString).withDefault([]),
  filters: getFiltersStateParser().withDefault([]),
  joinOperator: parseAsStringEnum(["and", "or"]).withDefault("and"),
});

const lotPositionFields = {
  productId: z.uuid().meta({ description: "ID del producto" }),
  variantId: z.uuid().meta({ description: "ID de la variante" }),
  warehouseId: z.uuid().meta({ description: "ID del almacén" }),
};

const lotNumber = z.string().min(1, { error: "Número de lote es requerido" })
  .meta({ description: "Número de lote" });
const isoLotDate = z.iso.datetime().transform((date) => new Date(date)).nullable();

const apiDates = {
  manufactureDate: isoLotDate.meta({ description: "Fecha de fabricación (ISO string)" }),
  expirationDate: isoLotDate.meta({ description: "Fecha de expiración (ISO string)" }),
};

const formDates = {
  manufactureDate: z.date().nullable().meta({ description: "Fecha de fabricación" }),
  expirationDate: z.date().nullable().meta({ description: "Fecha de expiración" }),
};

function validateLotDateOrder(data: Partial<Parameters<typeof lotDateOrderError>[0]>, ctx: z.RefinementCtx) {
  const message = lotDateOrderError({
    manufactureDate: data.manufactureDate ?? null,
    expirationDate: data.expirationDate ?? null,
  });
  if (message) ctx.addIssue({ code: "custom", path: ["expirationDate"], message });
}

export const createLotSchema = z.object({ ...lotPositionFields, lotNumber, ...apiDates })
  .superRefine(validateLotDateOrder);

export const updateLotSchema = z.object({ lotNumber, ...apiDates })
  .partial()
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: "Indica el número o una fecha para actualizar el lote.",
  })
  .superRefine(validateLotDateOrder);

export const createLotFormSchema = z.object({ ...lotPositionFields, lotNumber, ...formDates })
  .superRefine(validateLotDateOrder);

export const updateLotFormSchema = z.object({ lotNumber, ...formDates })
  .superRefine(validateLotDateOrder);

export type GetLotsSchema = Awaited<ReturnType<typeof lotsSearchParamsCache.parse>>;
export type CreateLotSchema = z.infer<typeof createLotSchema>;
export type UpdateLotSchema = z.infer<typeof updateLotSchema>;
export type CreateLotFormSchema = z.infer<typeof createLotFormSchema>;
export type UpdateLotFormSchema = z.infer<typeof updateLotFormSchema>;
