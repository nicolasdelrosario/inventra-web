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

export const createLotSchema = z
  .object({
    productId: z.uuid().meta({
      description: "ID del producto",
    }),

    variantId: z.uuid().meta({
      description: "ID de la variante",
    }),

    warehouseId: z.uuid().meta({
      description: "ID del almacén",
    }),

    lotNumber: z
      .string()
      .min(1, {
        error: "Número de lote es requerido",
      })
      .meta({
        description: "Número de lote",
      }),

    manufactureDate: z.iso.datetime().nullable().meta({
      description: "Fecha de fabricación (ISO string)",
    }),

    expirationDate: z.iso.datetime().nullable().meta({
      description: "Fecha de expiración (ISO string)",
    }),
  })
  .transform((data) => ({
    ...data,

    manufactureDate: data.manufactureDate
      ? new Date(data.manufactureDate)
      : null,

    expirationDate: data.expirationDate ? new Date(data.expirationDate) : null,
  }))
  .superRefine((data, ctx) => {
    if (
      data.manufactureDate &&
      data.expirationDate &&
      data.expirationDate <= data.manufactureDate
    ) {
      ctx.addIssue({
        code: "custom",
        message: "La fecha de expiración debe ser mayor a la de fabricación",
        path: ["expirationDate"],
      });
    }
  });

export const updateLotSchema = z
  .object({
    lotNumber: z
      .string()
      .min(1, {
        error: "Número de lote es requerido",
      })
      .meta({
        description: "Número de lote",
      }),

    manufactureDate: z.iso.datetime().nullable().meta({
      description: "Fecha de fabricación (ISO string)",
    }),

    expirationDate: z.iso.datetime().nullable().meta({
      description: "Fecha de expiración (ISO string)",
    }),
  })
  .transform((data) => ({
    ...data,

    manufactureDate: data.manufactureDate
      ? new Date(data.manufactureDate)
      : null,

    expirationDate: data.expirationDate ? new Date(data.expirationDate) : null,
  }))
  .superRefine((data, ctx) => {
    if (
      data.manufactureDate &&
      data.expirationDate &&
      data.expirationDate <= data.manufactureDate
    ) {
      ctx.addIssue({
        code: "custom",
        message: "La fecha de expiración debe ser mayor a la de fabricación",
        path: ["expirationDate"],
      });
    }
  });

export type GetLotsSchema = Awaited<
  ReturnType<typeof lotsSearchParamsCache.parse>
>;
export type CreateLotSchema = z.infer<typeof createLotSchema>;
export type UpdateLotSchema = z.infer<typeof updateLotSchema>;

export const createLotFormSchema = z
  .object({
    productId: z.uuid().meta({
      description: "ID del producto",
    }),

    variantId: z.uuid().meta({
      description: "ID de la variante",
    }),

    warehouseId: z.uuid().meta({
      description: "ID del almacén",
    }),

    lotNumber: z
      .string()
      .min(1, {
        error: "Número de lote es requerido",
      })
      .meta({
        description: "Número de lote",
      }),

    manufactureDate: z.date().nullable().meta({
      description: "Fecha de fabricación",
    }),

    expirationDate: z.date().nullable().meta({
      description: "Fecha de expiración",
    }),
  })
  .superRefine((data, ctx) => {
    if (
      data.manufactureDate &&
      data.expirationDate &&
      data.expirationDate <= data.manufactureDate
    ) {
      ctx.addIssue({
        code: "custom",
        message: "La fecha de expiración debe ser mayor a la de fabricación",
        path: ["expirationDate"],
      });
    }
  });

export const updateLotFormSchema = z
  .object({
    lotNumber: z
      .string()
      .min(1, {
        error: "Número de lote es requerido",
      })
      .meta({
        description: "Número de lote",
      }),

    manufactureDate: z.date().nullable().meta({
      description: "Fecha de fabricación",
    }),

    expirationDate: z.date().nullable().meta({
      description: "Fecha de expiración",
    }),
  })
  .superRefine((data, ctx) => {
    if (
      data.manufactureDate &&
      data.expirationDate &&
      data.expirationDate <= data.manufactureDate
    ) {
      ctx.addIssue({
        code: "custom",
        message: "La fecha de expiración debe ser mayor a la de fabricación",
        path: ["expirationDate"],
      });
    }
  });

export type CreateLotFormSchema = z.infer<typeof createLotFormSchema>;
export type UpdateLotFormSchema = z.infer<typeof updateLotFormSchema>;
