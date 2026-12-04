import { and, asc, desc, eq, gt, gte, lt, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";

import { EXPORT_ROW_LIMIT, limitExportRows } from "@/lib/export";
import type { ReportFilters } from "@/models/reports/schemas";
import { db } from "@/server/db";
import type { Movement } from "@/server/db/schema";
import {
  categories,
  kardex,
  movements,
  products,
  productVariants,
  stock,
  warehouses,
} from "@/server/db/schema";
import { decodeIntegerTotal } from "@/server/db/utils";

const origin = alias(warehouses, "report_origin");
const destination = alias(warehouses, "report_destination");

async function bounded<T>(query: PromiseLike<T[]>) {
  return limitExportRows(await query);
}

type MovementReportRow = {
  date: Date;
  type: Movement["type"];
  reason: Movement["reason"];
  reference: string | null;
  product: string;
  sku: string;
  variant: string;
  warehouse: string;
  direction: string;
  quantity: number;
  origin: string | null;
  destination: string | null;
};
type BoundedRows<T> = { rows: T[]; truncated: boolean; limit: number };

export async function getReportFilterOptions(companyId: string) {
  const [productOptions, warehouseOptions] = await Promise.all([
    db
      .select({ id: products.id, name: products.name, sku: products.sku })
      .from(products)
      .where(eq(products.companyId, companyId))
      .orderBy(asc(products.name)),
    db
      .select({ id: warehouses.id, name: warehouses.name })
      .from(warehouses)
      .where(eq(warehouses.companyId, companyId))
      .orderBy(asc(warehouses.name)),
  ]);
  return { products: productOptions, warehouses: warehouseOptions };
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
  if (filters.productId) {
    const [product] = await db
      .select({ id: products.id })
      .from(products)
      .where(
        and(
          eq(products.id, filters.productId),
          eq(products.companyId, companyId)
        )
      )
      .limit(1);
    if (!product) return limitExportRows([]);
  }
  if (filters.warehouseId) {
    const [warehouse] = await db
      .select({ id: warehouses.id })
      .from(warehouses)
      .where(
        and(
          eq(warehouses.id, filters.warehouseId),
          eq(warehouses.companyId, companyId)
        )
      )
      .limit(1);
    if (!warehouse) return limitExportRows([]);
  }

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
    return bounded(
      db
        .select({
          date: movements.createdAt,
          type: kardex.type,
          reason: kardex.reason,
          reference: movements.referenceNumber,
          product: products.name,
          sku: products.sku,
          variant: productVariants.name,
          warehouse: warehouses.name,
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
        .limit(EXPORT_ROW_LIMIT + 1)
    );
  }

  const quantity = sql`coalesce(sum(${stock.quantity}), 0)::text`.mapWith(decodeIntegerTotal);
  const conditions = and(
    eq(stock.companyId, companyId),
    productFilter,
    filters.warehouseId ? eq(stock.warehouseId, filters.warehouseId) : undefined
  );
  const variantColumns = {
    variant: productVariants.name,
  };

  if (filters.report === "warehouse")
    return bounded(
      db
        .select({
          warehouse: warehouses.name,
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
        .innerJoin(
          warehouses,
          and(
            eq(stock.warehouseId, warehouses.id),
            eq(warehouses.companyId, companyId)
          )
        )
        .where(conditions)
        .groupBy(
          warehouses.id,
          warehouses.name,
          products.id,
          products.name,
          products.sku,
          productVariants.id,
          productVariants.name
        )
        .orderBy(
          asc(warehouses.name),
          asc(warehouses.id),
          asc(products.name),
          asc(products.id),
          asc(productVariants.name),
          asc(productVariants.id)
        )
        .limit(EXPORT_ROW_LIMIT + 1)
    );
  if (filters.report === "category")
    return bounded(
      db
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
          productVariants.name
        )
        .orderBy(
          asc(categories.name),
          asc(categories.id),
          asc(products.name),
          asc(products.id),
          asc(productVariants.name),
          asc(productVariants.id)
        )
        .limit(EXPORT_ROW_LIMIT + 1)
    );
  if (filters.report === "stock")
    return bounded(
      db
        .select({
          warehouse: warehouses.name,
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
        .innerJoin(
          warehouses,
          and(
            eq(stock.warehouseId, warehouses.id),
            eq(warehouses.companyId, companyId)
          )
        )
        .where(conditions)
        .groupBy(
          warehouses.id,
          warehouses.name,
          products.id,
          products.name,
          products.sku,
          productVariants.id,
          productVariants.name
        )
        .orderBy(
          asc(warehouses.name),
          asc(warehouses.id),
          asc(products.name),
          asc(products.id),
          asc(productVariants.name),
          asc(productVariants.id)
        )
        .limit(EXPORT_ROW_LIMIT + 1)
    );

  const rows = await db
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
    .limit(EXPORT_ROW_LIMIT + 1);
  return bounded(Promise.resolve(rows));
}
