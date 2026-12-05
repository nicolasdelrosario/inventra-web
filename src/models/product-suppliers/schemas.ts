import {
  parseAsArrayOf,
  parseAsString,
  parseAsStringEnum,
} from "nuqs/server";
import * as z from "zod";

import { flagConfig } from "@/config/flag";
import { CENTS_PER_SOL } from "@/core/constants";
import { SOLES_AMOUNT_PATTERN, solesToCents } from "@/lib/money";
import {
  getFiltersStateParser,
  getSortingStateParser,
  parseAsTablePage,
  parseAsTablePageSize,
} from "@/lib/parsers";
import { createScopedTableSearch } from "@/lib/scoped-table-search";
import { type ProductSupplier } from "@/server/db/schema";

export const {
  cache: productSuppliersSearchParamsCache,
  queryKeys: productSuppliersQueryKeys,
} = createScopedTableSearch("suppliers", {
  filterFlag: parseAsStringEnum(
    flagConfig.featureFlags.map((flag) => flag.value)
  ),
  page: parseAsTablePage,
  perPage: parseAsTablePageSize,
  sort: getSortingStateParser<ProductSupplier>().withDefault([
    { id: "createdAt", desc: true },
  ]),
  supplierId: parseAsString.withDefault(""),
  supplierName: parseAsString.withDefault(""),
  supplierSku: parseAsString.withDefault(""),
  leadTimeDays: parseAsString.withDefault(""),
  lastPriceCents: parseAsString.withDefault(""),
  createdAt: parseAsArrayOf(parseAsString).withDefault([]),
  filters: getFiltersStateParser().withDefault([]),
  joinOperator: parseAsStringEnum(["and", "or"]).withDefault("and"),
});

const MAX_STORED_INTEGER = 2_147_483_647;
const priceRangeError = "El precio debe estar entre S/ 0 y S/ 21,474,836.47.";
const daysError = "Ingresa un plazo en días enteros desde 0 hasta 2,147,483,647.";
const leadTimeDaysSchema = z.number({ error: daysError })
  .int({ error: daysError })
  .min(0, { error: daysError })
  .max(MAX_STORED_INTEGER, { error: daysError })
  .nullable();
const lastPriceCentsSchema = z.number({ error: "Ingresa el precio en céntimos." })
  .int({ error: "El precio debe expresarse en céntimos enteros." })
  .min(0, { error: priceRangeError })
  .max(MAX_STORED_INTEGER, { error: priceRangeError })
  .nullable();

export const createProductSupplierSchema = z.object({
  supplierId: z
    .uuid({ error: "Selecciona un proveedor." })
    .meta({ description: "ID del proveedor" }),

  supplierSku: z
    .string()
    .trim()
    .nullable()
    .optional()
    .meta({ description: "Sku del proveedor" }),

  leadTimeDays: leadTimeDaysSchema.optional().meta({ description: "Tiempo de entrega en días" }),
  lastPriceCents: lastPriceCentsSchema.optional().meta({ description: "Último precio en céntimos" }),
});

export const updateProductSupplierSchema = createProductSupplierSchema.partial().refine(
  (values) => Object.values(values).some((value) => value !== undefined),
  "Indica al menos un dato del vínculo."
);

export const productSupplierFormSchema = createProductSupplierSchema
  .omit({ leadTimeDays: true, lastPriceCents: true })
  .extend({
    leadTimeDays: z.string().trim()
      .regex(/^\d*$/, { error: daysError })
      .transform((value) => value === "" ? null : Number(value))
      .pipe(leadTimeDaysSchema),
    lastPrice: z.string().trim()
      .refine((value) => value === "" || SOLES_AMOUNT_PATTERN.test(value), {
        error: "Ingresa un precio en soles con hasta dos decimales.",
        abort: true,
      })
      .refine((value) => Number(value.replace(",", ".")) <= MAX_STORED_INTEGER / CENTS_PER_SOL, {
        error: priceRangeError,
      })
      .transform((value) => value === "" ? null : solesToCents(value))
      .pipe(lastPriceCentsSchema),
  })
  .transform(({ lastPrice, ...values }) => ({ ...values, lastPriceCents: lastPrice }));

export type GetProductSuppliersSchema = Awaited<
  ReturnType<typeof productSuppliersSearchParamsCache.parse>
>;

export type ProductSupplierFormValues = z.input<typeof productSupplierFormSchema>;

export type CreateProductSupplierSchema = z.infer<
  typeof createProductSupplierSchema
>;
export type UpdateProductSupplierSchema = z.infer<
  typeof updateProductSupplierSchema
>;
