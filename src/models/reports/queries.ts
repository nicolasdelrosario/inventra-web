import { and, asc, desc, eq, gt, gte, lt, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";

import { EXPORT_ROW_LIMIT, limitExportRows } from "@/lib/export";
import { ProductsService } from "@/models/products/mvc/service";
import type { ReportFilters } from "@/models/reports/schemas";
import { selectTransferableQuantity } from "@/models/stocks/availability";
import { db } from "@/server/db";
import type { Movement } from "@/server/db/schema";
import {
  categories,
  kardex,
  lots,
  movements,
  products,
  productVariants,
  stock,
  warehouses,
} from "@/server/db/schema";
import { decodeIntegerTotal } from "@/server/db/utils";

const origin = alias(warehouses, "report_origin");
const destination = alias(warehouses, "report_destination");

export const REPORT_PAGE_SIZE = 25;

type MovementReportRow = {
  movementId: string;
  date: Date;
  type: Movement["type"];
  reason: Movement["reason"];
  reference: string | null;
  product: string;
  sku: string;
  variant: string;
  variantSku: string;
  warehouse: string;
  lotId: string | null;
  lotNumber: string | null;
  direction: string;
  quantity: number;
  origin: string | null;
  destination: string | null;
};
type BoundedRows<T> = { rows: T[]; truncated: boolean; limit: number };

export async function getReportFilterOptions(companyId: string, productId?: string) {
  const [productOptions, warehouseOptions] = await Promise.all([
    productId ? ProductsService.getOptions(companyId, { id: productId }) : [],
    db
      .select({ id: warehouses.id, name: warehouses.name })
      .from(warehouses)
      .where(eq(warehouses.companyId, companyId))
      .orderBy(asc(warehouses.name)),
  ]);
  return { product: productOptions[0], warehouses: warehouseOptions };
}

export async function hasAvailableReportReferences(
  companyId: string,
  filters: ReportFilters
) {
  const [product, warehouse] = await Promise.all([
    filters.productId
      ? db
          .select({ id: products.id })
          .from(products)
          .where(
            and(
              eq(products.id, filters.productId),
              eq(products.companyId, companyId)
            )
          )
          .limit(1)
      : Promise.resolve([true]),
    filters.warehouseId
      ? db
          .select({ id: warehouses.id })
          .from(warehouses)
          .where(
            and(
              eq(warehouses.id, filters.warehouseId),
              eq(warehouses.companyId, companyId)
            )
          )
          .limit(1)
      : Promise.resolve([true]),
  ]);
  return product.length > 0 && warehouse.length > 0;
}

export function getReportRows(
  companyId: string,
  filters: ReportFilters & { report: "movements" }
): Promise<BoundedRows<MovementReportRow>>;
export function getReportRows(
  companyId: string,
  filters: ReportFilters
): Promise<BoundedRows<Record<string, unknown>>>;
export async function getReportRows(
  companyId: string,
  filters: ReportFilters
): Promise<BoundedRows<Record<string, unknown>>> {
  const rows = await selectReportRows(companyId, filters, EXPORT_ROW_LIMIT + 1, 0);
  return limitExportRows(rows);
}

export async function getReportPage(companyId: string, filters: ReportFilters, page: number) {
  const offset = (page - 1) * REPORT_PAGE_SIZE;
  const rows = await selectReportRows(companyId, filters, REPORT_PAGE_SIZE + 1, offset);
  return { rows: rows.slice(0, REPORT_PAGE_SIZE), hasNext: rows.length > REPORT_PAGE_SIZE, offset };
}

async function selectReportRows(
  companyId: string,
  filters: ReportFilters,
  limit: number,
  offset: number
): Promise<Record<string, unknown>[]> {
  if (!(await hasAvailableReportReferences(companyId, filters))) return [];

  const productFilter = filters.productId
    ? eq(products.id, filters.productId)
    : undefined;

  if (filters.report === "movements") {
    const from = filters.from
      ? new Date(`${filters.from}T00:00:00.000Z`)
      : undefined;
    const toExclusive = filters.to
      ? new Date(`${filters.to}T00:00:00.000Z`)
      : undefined;
    toExclusive?.setUTCDate(toExclusive.getUTCDate() + 1);
    const direction = sql<string>`CASE WHEN ${kardex.entryQuantity} > 0 THEN 'Entrada' ELSE 'Salida' END`;
    return db
      .select({
        movementId: movements.id,
        date: movements.createdAt,
        type: kardex.type,
        reason: kardex.reason,
        reference: movements.referenceNumber,
        product: products.name,
        sku: products.sku,
        variant: productVariants.name,
        variantSku: productVariants.sku,
        warehouse: warehouses.name,
        lotId: lots.id,
        lotNumber: lots.lotNumber,
        direction,
        quantity: sql<number>`CASE WHEN ${kardex.entryQuantity} > 0 THEN ${kardex.entryQuantity} ELSE ${kardex.exitQuantity} END`,
        origin: origin.name,
        destination: destination.name,
      })
      .from(kardex)
      .innerJoin(
        movements,
        and(
          eq(kardex.movementId, movements.id),
          eq(movements.companyId, companyId)
        )
      )
      .innerJoin(
        products,
        and(
          eq(kardex.productId, products.id),
          eq(products.companyId, companyId)
        )
      )
      .innerJoin(
        productVariants,
        and(
          eq(kardex.variantId, productVariants.id),
          eq(productVariants.companyId, companyId),
          eq(productVariants.productId, kardex.productId)
        )
      )
      .innerJoin(
        warehouses,
        and(
          eq(kardex.warehouseId, warehouses.id),
          eq(warehouses.companyId, companyId)
        )
      )
      .leftJoin(
        lots,
        and(
          eq(lots.id, kardex.lotId),
          eq(lots.companyId, companyId),
          eq(lots.productId, kardex.productId),
          eq(lots.variantId, kardex.variantId),
          eq(lots.warehouseId, kardex.warehouseId)
        )
      )
      .leftJoin(
        origin,
        and(
          eq(origin.id, movements.warehouseOriginId),
          eq(origin.companyId, companyId)
        )
      )
      .leftJoin(
        destination,
        and(
          eq(destination.id, movements.warehouseDestinationId),
          eq(destination.companyId, companyId)
        )
      )
      .where(
        and(
          eq(kardex.companyId, companyId),
          productFilter,
          filters.warehouseId
            ? eq(kardex.warehouseId, filters.warehouseId)
            : undefined,
          from ? gte(movements.createdAt, from) : undefined,
          toExclusive ? lt(movements.createdAt, toExclusive) : undefined
        )
      )
      .orderBy(
        desc(movements.createdAt),
        desc(kardex.sequence),
        desc(kardex.id)
      )
      .limit(limit)
      .offset(offset);
  }

  const quantity = sql`coalesce(sum(${stock.quantity}), 0)::text`.mapWith(decodeIntegerTotal);
  const conditions = and(
    eq(stock.companyId, companyId),
    productFilter,
    filters.warehouseId ? eq(stock.warehouseId, filters.warehouseId) : undefined
  );
  const variantColumns = {
    variant: productVariants.name,
    variantSku: productVariants.sku,
  };

  const isStockReport = filters.report === "stock";
  if (isStockReport || filters.report === "warehouse")
    return db
      .select({
        stockId: stock.id,
        warehouse: warehouses.name,
        product: products.name,
        sku: products.sku,
        ...variantColumns,
        quantity: stock.quantity,
        ...(isStockReport && {
          reservedQuantity: stock.reservedQuantity,
          available: selectTransferableQuantity(),
        }),
      })
      .from(stock)
      .innerJoin(
        products,
        and(
          eq(stock.productId, products.id),
          eq(products.companyId, companyId)
        )
      )
      .innerJoin(
        productVariants,
        and(
          eq(stock.variantId, productVariants.id),
          eq(productVariants.companyId, companyId),
          eq(productVariants.productId, stock.productId)
        )
      )
      .innerJoin(
        warehouses,
        and(
          eq(stock.warehouseId, warehouses.id),
          eq(warehouses.companyId, companyId)
        )
      )
      .where(conditions)
      .orderBy(
        asc(warehouses.name),
        asc(warehouses.id),
        asc(products.name),
        asc(products.id),
        asc(productVariants.name),
        asc(productVariants.id)
      )
      .limit(limit)
      .offset(offset);
  if (filters.report === "category")
    return db
      .select({
        category: categories.name,
        product: products.name,
        sku: products.sku,
        ...variantColumns,
        quantity,
      })
      .from(stock)
      .innerJoin(
        products,
        and(
          eq(stock.productId, products.id),
          eq(products.companyId, companyId)
        )
      )
      .innerJoin(
        productVariants,
        and(
          eq(stock.variantId, productVariants.id),
          eq(productVariants.companyId, companyId),
          eq(productVariants.productId, stock.productId)
        )
      )
      .leftJoin(
        categories,
        and(
          eq(products.categoryId, categories.id),
          eq(categories.companyId, companyId)
        )
      )
      .innerJoin(
        warehouses,
        and(
          eq(stock.warehouseId, warehouses.id),
          eq(warehouses.companyId, companyId)
        )
      )
      .where(conditions)
      .groupBy(
        categories.id,
        categories.name,
        products.id,
        products.name,
        products.sku,
        productVariants.id,
        productVariants.name,
        productVariants.sku
      )
      .orderBy(
        asc(categories.name),
        asc(categories.id),
        asc(products.name),
        asc(products.id),
        asc(productVariants.name),
        asc(productVariants.id)
      )
      .limit(limit)
      .offset(offset);
  return db
    .select({
      productId: products.id,
      product: products.name,
      sku: products.sku,
      minStock: products.minStock,
      quantity,
    })
    .from(products)
    .leftJoin(
      stock,
      and(eq(stock.productId, products.id), eq(stock.companyId, companyId))
    )
    .where(
      and(
        eq(products.companyId, companyId),
        eq(products.isActive, true),
        productFilter,
        gt(products.minStock, 0)
      )
    )
    .groupBy(products.id, products.name, products.sku, products.minStock)
    .having(sql`coalesce(sum(${stock.quantity}), 0) < ${products.minStock}`)
    .orderBy(asc(products.name), asc(products.id))
    .limit(limit)
    .offset(offset);
}
