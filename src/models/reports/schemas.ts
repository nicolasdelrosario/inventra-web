import * as z from "zod";

const optionalFilter = <T extends z.ZodType>(schema: T) =>
  z.preprocess(
    (value) =>
      typeof value === "string" && value.trim() === "" ? undefined : value,
    schema.optional()
  );

export const reportTypeSchema = z.enum([
  "stock", "movements", "warehouse", "category", "low-stock",
]);

export const reportFiltersSchema = z
  .object({
    report: reportTypeSchema.default("stock"),
    from: optionalFilter(z.iso.date()),
    to: optionalFilter(z.iso.date()),
    productId: optionalFilter(z.uuid()),
    warehouseId: optionalFilter(z.uuid()),
  })
  .superRefine(({ report, from, to, warehouseId }, ctx) => {
    if (from && to && from > to)
      ctx.addIssue({
        code: "custom",
        message: "La fecha inicial debe ser igual o anterior a la final",
        path: ["to"],
      });
    if (report !== "movements" && (from || to))
      ctx.addIssue({
        code: "custom",
        message: "Las fechas solo aplican al reporte de movimientos",
        path: ["from"],
      });
    if (report === "low-stock" && warehouseId)
      ctx.addIssue({
        code: "custom",
        message: "El stock bajo se calcula por producto en todos los almacenes",
        path: ["warehouseId"],
      });
  });

type ReportSearchParams = Record<string, string | string[] | undefined>;

export function readReportFilterParams(
  params: URLSearchParams | ReportSearchParams
) {
  const first = (key: keyof ReportSearchParams) => {
    if (params instanceof URLSearchParams) return params.get(key) ?? undefined;
    const value = params[key];
    return Array.isArray(value) ? value[0] : value;
  };

  return {
    report: first("report"),
    from: first("from"),
    to: first("to"),
    productId: first("productId"),
    warehouseId: first("warehouseId"),
  };
}

export function parseReportFilters(params: URLSearchParams | ReportSearchParams) {
  return reportFiltersSchema.safeParse(readReportFilterParams(params));
}

export type ReportFilters = z.infer<typeof reportFiltersSchema>;
