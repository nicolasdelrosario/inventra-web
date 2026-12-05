import { and, asc, countDistinct, desc, eq, gt, gte, inArray, lt, sql } from "drizzle-orm";
import { alias, type PgSelect } from "drizzle-orm/pg-core";

import { MovementType } from "@/core/constants";
import { EXPORT_ROW_LIMIT, limitExportRows } from "@/lib/export";
import { selectLowStockProducts } from "@/models/inventory-alerts/queries";
import { ProductsService } from "@/models/products/mvc/service";
import type { ReportFilters } from "@/models/reports/schemas";
import { selectTransferableQuantity } from "@/models/stocks/availability";
import { db, readSnapshot } from "@/server/db";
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
type ReportReader = Pick<typeof db, "select">;
type ReportReferences = Pick<ReportFilters, "productId" | "warehouseId">;
type BoundedRows<T> = { rows: T[]; truncated: boolean; limit: number; referencesAvailable: boolean };

export async function getReportFilterOptions(companyId: string, productId?: string, queryDb: ReportReader = db) {
  const [product] = productId ? await ProductsService.getOptions(companyId, { id: productId }, queryDb) : [];
  const warehouseOptions = await queryDb
    .select({ id: warehouses.id, name: warehouses.name })
    .from(warehouses)
    .where(eq(warehouses.companyId, companyId))
    .orderBy(asc(warehouses.name));
  return { product, warehouses: warehouseOptions };
}

export async function hasAvailableReportReferences(
  companyId: string,
  { productId, warehouseId }: ReportFilters,
  queryDb: ReportReader = db
) {
  if (productId) {
    const [product] = await queryDb.select({ id: products.id })
      .from(products)
      .where(and(eq(products.id, productId), eq(products.companyId, companyId)))
      .limit(1);
    if (!product) return false;
  }
  if (warehouseId) {
    const [warehouse] = await queryDb.select({ id: warehouses.id })
      .from(warehouses)
      .where(and(eq(warehouses.id, warehouseId), eq(warehouses.companyId, companyId)))
      .limit(1);
    if (!warehouse) return false;
  }
  return true;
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
  async function readRows(queryDb: ReportReader) {
    const referencesAvailable = await hasAvailableReportReferences(companyId, filters, queryDb);
    const rows = referencesAvailable
      ? await selectReportRows(queryDb, companyId, filters, EXPORT_ROW_LIMIT + 1, 0)
      : [];
    return { ...limitExportRows(rows), referencesAvailable };
  }
  return filters.productId || filters.warehouseId ? readSnapshot(readRows) : readRows(db);
}

export async function getReportPage(
  companyId: string,
  filters: ReportFilters | null,
  page: number,
  draftReferences: ReportReferences = {}
) {
  return readSnapshot(async (queryDb) => {
    const selected = filters ?? draftReferences;
    const options = await getReportFilterOptions(companyId, selected.productId, queryDb);
    const warehouse = options.warehouses.find(({ id }) => id === selected.warehouseId?.toLowerCase());
    const unavailableField = filters?.productId && !options.product ? "productId"
      : filters?.warehouseId && !warehouse ? "warehouseId"
      : undefined;
    if (!filters || unavailableField) return { options, warehouse, unavailableField, result: null };

    const offset = (page - 1) * REPORT_PAGE_SIZE;
    const rows = await selectReportRows(queryDb, companyId, filters, REPORT_PAGE_SIZE + 1, offset);
    const result = { rows: rows.slice(0, REPORT_PAGE_SIZE), hasNext: rows.length > REPORT_PAGE_SIZE, offset };
    return { options, warehouse, unavailableField, result };
  });
}

function selectMovementReportRows(
  companyId: string,
  { productId, warehouseId, movementType, from, toExclusive }:
    Pick<ReportFilters, "productId" | "warehouseId" | "movementType"> & { from?: Date; toExclusive?: Date },
  queryDb: ReportReader = db
) {
  return queryDb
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
      direction: sql<string>`CASE WHEN ${kardex.entryQuantity} > 0 THEN 'Entrada' ELSE 'Salida' END`,
      quantity: sql<number>`CASE WHEN ${kardex.entryQuantity} > 0 THEN ${kardex.entryQuantity} ELSE ${kardex.exitQuantity} END`.as("quantity"),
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
        productId ? eq(products.id, productId) : undefined,
        warehouseId ? eq(kardex.warehouseId, warehouseId) : undefined,
        movementType ? eq(kardex.type, movementType) : undefined,
        from ? gte(movements.createdAt, from) : undefined,
        toExclusive ? lt(movements.createdAt, toExclusive) : undefined
      )
    );
}

export function getMovementReportActivity(companyId: string, from: Date, toExclusive: Date) {
  const lines = selectMovementReportRows(companyId, { from, toExclusive }).as("activity_lines");
  return db.select({
    day: sql<string>`to_char(${lines.date} AT TIME ZONE 'UTC', 'YYYY-MM-DD')`,
    type: lines.type,
    quantity: sql`sum(${lines.quantity})::text`.mapWith(decodeIntegerTotal),
  })
    .from(lines)
    .where(inArray(lines.type, [MovementType.ENTRY, MovementType.EXIT]))
    .groupBy(sql`1`, lines.type);
}

function scopeStockReportPositions<T extends PgSelect>(
  query: T,
  companyId: string,
  filters: Pick<ReportFilters, "productId" | "warehouseId" | "positiveStock">
) {
  return query
    .innerJoin(
      products,
      and(eq(stock.productId, products.id), eq(products.companyId, companyId))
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
      and(eq(stock.warehouseId, warehouses.id), eq(warehouses.companyId, companyId))
    )
    .where(and(
      eq(stock.companyId, companyId),
      filters.productId ? eq(products.id, filters.productId) : undefined,
      filters.warehouseId ? eq(stock.warehouseId, filters.warehouseId) : undefined,
      filters.positiveStock ? gt(stock.quantity, 0) : undefined
    ));
}

export function getStockReportWarehouseCounts(companyId: string) {
  return scopeStockReportPositions(
    db.select({
      warehouseId: warehouses.id,
      warehouse: warehouses.name,
      variants: countDistinct(stock.variantId),
    }).from(stock).$dynamic(),
    companyId,
    { positiveStock: "true" }
  )
    .groupBy(warehouses.id, warehouses.name)
    .orderBy(asc(warehouses.name), asc(warehouses.id));
}

async function selectReportRows(
  queryDb: ReportReader,
  companyId: string,
  filters: ReportFilters,
  limit: number,
  offset: number
): Promise<Record<string, unknown>[]> {
  if (filters.report === "movements") {
    const from = filters.from ? new Date(`${filters.from}T00:00:00.000Z`) : undefined;
    const toExclusive = filters.to ? new Date(`${filters.to}T00:00:00.000Z`) : undefined;
    toExclusive?.setUTCDate(toExclusive.getUTCDate() + 1);
    return selectMovementReportRows(companyId, { ...filters, from, toExclusive }, queryDb)
      .orderBy(
        desc(movements.createdAt),
        desc(kardex.sequence),
        desc(kardex.id)
      )
      .limit(limit)
      .offset(offset);
  }

  const quantity = sql`coalesce(sum(${stock.quantity}), 0)::text`.mapWith(decodeIntegerTotal);
  const variantColumns = {
    variant: productVariants.name,
    variantSku: productVariants.sku,
  };

  const isStockReport = filters.report === "stock";
  if (isStockReport || filters.report === "warehouse")
    return scopeStockReportPositions(
      queryDb.select({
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
      }).from(stock).$dynamic(),
      companyId,
      filters
    )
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
    return scopeStockReportPositions(
      queryDb.select({
        category: categories.name,
        product: products.name,
        sku: products.sku,
        ...variantColumns,
        quantity,
      }).from(stock).$dynamic(),
      companyId,
      filters
    )
      .leftJoin(
        categories,
        and(
          eq(products.categoryId, categories.id),
          eq(categories.companyId, companyId)
        )
      )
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
  return selectLowStockProducts(companyId, { productId: filters.productId, queryDb })
    .orderBy(asc(products.name), asc(products.id))
    .limit(limit)
    .offset(offset);
}
