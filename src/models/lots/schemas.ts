import {
  createSearchParamsCache,
  parseAsArrayOf,
  parseAsInteger,
  parseAsString,
  parseAsStringEnum,
} from "nuqs/server";
import * as z from "zod";

import { flagConfig } from "@/config/flag";
import { getFiltersStateParser, getSortingStateParser } from "@/lib/parsers";
import { type Lot } from "@/server/db/schema";

export const lotsSearchParamsCache = createSearchParamsCache({
  filterFlag: parseAsStringEnum(
    flagConfig.featureFlags.map((flag) => flag.value)
  ),
  page: parseAsInteger.withDefault(1),
  perPage: parseAsInteger.withDefault(10),
  sort: getSortingStateParser<Lot>().withDefault([
    {
      id: "createdAt",
      desc: true,
    },
  ]),
  lotNumber: parseAsString.withDefault(""),
  manufactureDate: parseAsArrayOf(parseAsInteger).withDefault([]),
  expirationDate: parseAsArrayOf(parseAsInteger).withDefault([]),
  initialQuantity: parseAsArrayOf(parseAsInteger).withDefault([]),
  currentQuantity: parseAsArrayOf(parseAsInteger).withDefault([]),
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

    initialQuantity: z
      .number()
      .positive({
        error: "Cantidad inicial debe ser mayor a 0",
      })
      .meta({
        description: "Cantidad inicial",
      }),

    currentQuantity: z
      .number()
      .nonnegative({
        error: "Cantidad actual no puede ser negativa",
      })
      .meta({
        description: "Cantidad actual",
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

    if (data.currentQuantity > data.initialQuantity) {
      ctx.addIssue({
        code: "custom",
        message: "Cantidad actual no puede ser mayor a la inicial",
        path: ["currentQuantity"],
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

    initialQuantity: z
      .number()
      .positive({
        error: "Cantidad inicial debe ser mayor a 0",
      })
      .meta({
        description: "Cantidad inicial",
      }),

    currentQuantity: z
      .number()
      .nonnegative({
        error: "Cantidad actual no puede ser negativa",
      })
      .meta({
        description: "Cantidad actual",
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

    if (data.currentQuantity > data.initialQuantity) {
      ctx.addIssue({
        code: "custom",
        message: "Cantidad actual no puede ser mayor a la inicial",
        path: ["currentQuantity"],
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
