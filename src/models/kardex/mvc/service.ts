import {
  and,
  asc,
  count,
  desc,
  eq,
  getTableColumns,
  ilike,
  inArray,
  isNotNull,
  notIlike,
  sql,
} from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";

import { ServiceError } from "@/core/errors";
import { filterColumns } from "@/lib/filter-columns";
import { filterDateColumn } from "@/lib/filter-date-column";
import { idParamsSchema } from "@/lib/schemas";
import { GetKardexSchema } from "@/models/kardex/schemas";
import {
  getMovementCostCents,
  getWeightedAverageUnitCostCents,
  hasUnknownPositiveValue,
} from "@/models/kardex/valuation";
import { selectValuationPositions, type ValuationIssue } from "@/models/kardex/valuation-positions";
import { db } from "@/server/db";
import {
  kardex,
  lots,
  memberships,
  movements,
  products,
  productVariants,
  stock,
  users,
  warehouses,
} from "@/server/db/schema";
import { decodeIntegerTotal } from "@/server/db/utils";

type DbTransaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

type DiagnosticRow = {
  code: "legacy_kardex_sequence" | "stock_kardex_quantity" | "stock_lots_quantity";
  company_id: string;
  product_id: string;
  variant_id: string;
  warehouse_id: string;
  kardex_id: string | null;
  stock_id: string | null;
  stock_quantity: number | null;
  kardex_quantity: number | null;
  lot_quantity: string | null;
  product_name: string | null;
  variant_name: string | null;
  variant_sku: string | null;
  warehouse_name: string | null;
};

export class KardexUnvaluedBalanceError extends ServiceError {}

const historyColumns = {
  ...getTableColumns(kardex),
  totalCostCents: sql`${kardex.totalCostCents}::text`.mapWith(decodeIntegerTotal),
  balanceValueCents: sql`${kardex.balanceValueCents}::text`.mapWith(decodeIntegerTotal),
};
const responsibleMembership = alias(
  memberships,
  "kardex_responsible_membership"
);

function skuSearchPattern(value: string) {
  return `%${value.trim().replace(/[\\%_]/g, "\\$&")}%`;
}

export abstract class KardexService {
  static async getValuationIssues(companyId: string, page: number) {
    const pageSize = 20;
    const positions = selectValuationPositions(companyId).as("valuation_positions");
    const rows = await db
      .select({
        stockId: positions.stockId,
        productId: positions.productId,
        variantId: positions.variantId,
        warehouseId: positions.warehouseId,
        productName: products.name,
        variantName: productVariants.name,
        variantSku: productVariants.sku,
        warehouseName: warehouses.name,
        stockQuantity: positions.stockQuantity,
        stockSequence: positions.stockSequence,
        kardexQuantity: positions.kardexQuantity,
        kardexSequence: positions.kardexSequence,
        issue: sql<ValuationIssue>`${positions.issue}`,
      })
      .from(positions)
      .leftJoin(products, and(eq(products.id, positions.productId), eq(products.companyId, companyId)))
      .leftJoin(productVariants, and(
        eq(productVariants.id, positions.variantId),
        eq(productVariants.productId, products.id),
        eq(productVariants.companyId, companyId)
      ))
      .leftJoin(warehouses, and(eq(warehouses.id, positions.warehouseId), eq(warehouses.companyId, companyId)))
      .where(isNotNull(positions.issue))
      .orderBy(asc(products.name), asc(productVariants.sku), asc(warehouses.name), asc(positions.stockId))
      .limit(pageSize + 1)
      .offset((page - 1) * pageSize);
    return { issues: rows.slice(0, pageSize), hasNext: rows.length > pageSize };
  }

  static async getDiagnostics(
    companyId: string,
    { page, perPage }: { page: number; perPage: number }
  ) {
    const offset = (page - 1) * perPage;
    const result = await db.execute<{ total: string; data: DiagnosticRow[] }>(sql`
      WITH lot_totals AS (
        SELECT product_id, variant_id, warehouse_id, SUM(current_quantity::numeric) AS quantity
        FROM lots
        WHERE company_id = ${companyId} AND current_quantity <> 0
        GROUP BY product_id, variant_id, warehouse_id
      ), positions AS (
        SELECT product_id, variant_id, warehouse_id FROM stock WHERE company_id = ${companyId}
        UNION
        SELECT product_id, variant_id, warehouse_id FROM lot_totals
        UNION
        SELECT DISTINCT product_id, variant_id, warehouse_id
        FROM kardex WHERE company_id = ${companyId} AND sequence IS NOT NULL
      ), inventory AS (
        SELECT
          ${companyId}::uuid AS company_id,
          x.product_id,
          x.variant_id,
          x.warehouse_id,
          s.id AS stock_id,
          s.quantity AS stock_quantity,
          p.has_lots,
          (
            SELECT k.balance_quantity
            FROM kardex k
            WHERE k.company_id = ${companyId}
              AND (k.product_id, k.variant_id, k.warehouse_id) = (x.product_id, x.variant_id, x.warehouse_id)
              AND k.sequence IS NOT NULL
            ORDER BY k.sequence DESC
            LIMIT 1
          ) AS kardex_quantity,
          COALESCE(l.quantity, 0) AS lot_quantity
        FROM positions x
        INNER JOIN products p
          ON p.id = x.product_id AND p.company_id = ${companyId}
        LEFT JOIN stock s ON s.company_id = ${companyId}
          AND (s.product_id, s.variant_id, s.warehouse_id) = (x.product_id, x.variant_id, x.warehouse_id)
        LEFT JOIN lot_totals l ON (l.product_id, l.variant_id, l.warehouse_id) = (x.product_id, x.variant_id, x.warehouse_id)
      ), diagnostics AS (
        SELECT
          'legacy_kardex_sequence'::text AS code,
          k.company_id,
          k.product_id,
          k.variant_id,
          k.warehouse_id,
          k.id AS kardex_id,
          NULL::uuid AS stock_id,
          NULL::integer AS stock_quantity,
          NULL::integer AS kardex_quantity,
          NULL::numeric AS lot_quantity
        FROM kardex k
        WHERE k.company_id = ${companyId} AND k.sequence IS NULL

        UNION ALL

        SELECT
          'stock_kardex_quantity',
          i.company_id,
          i.product_id,
          i.variant_id,
          i.warehouse_id,
          NULL::uuid,
          i.stock_id,
          i.stock_quantity,
          i.kardex_quantity,
          NULL::numeric
        FROM inventory i
        WHERE i.kardex_quantity IS NOT NULL
          AND COALESCE(i.stock_quantity, 0) <> i.kardex_quantity

        UNION ALL

        SELECT
          'stock_lots_quantity',
          i.company_id,
          i.product_id,
          i.variant_id,
          i.warehouse_id,
          NULL::uuid,
          i.stock_id,
          i.stock_quantity,
          NULL::integer,
          i.lot_quantity
        FROM inventory i
        WHERE (i.has_lots OR i.lot_quantity <> 0)
          AND COALESCE(i.stock_quantity, 0) <> i.lot_quantity
      ), total AS (
        SELECT COUNT(*) AS value FROM diagnostics
      ), page_rows AS (
        SELECT *
        FROM diagnostics
        ORDER BY code, product_id, variant_id, warehouse_id, kardex_id
        LIMIT ${perPage} OFFSET ${offset}
      ), labeled_rows AS (
        SELECT
          d.code, d.company_id, d.product_id, d.variant_id, d.warehouse_id, d.kardex_id,
          d.stock_id, d.stock_quantity, d.kardex_quantity, d.lot_quantity::text AS lot_quantity,
          p.name AS product_name, v.name AS variant_name, v.sku AS variant_sku, w.name AS warehouse_name
        FROM page_rows d
        LEFT JOIN products p ON p.company_id = d.company_id AND p.id = d.product_id
        LEFT JOIN product_variants v ON v.company_id = d.company_id AND v.product_id = p.id AND v.id = d.variant_id
        LEFT JOIN warehouses w ON w.company_id = d.company_id AND w.id = d.warehouse_id
      )
      SELECT
        total.value AS total,
        COALESCE((
          SELECT json_agg(labeled_rows ORDER BY code, product_id, variant_id, warehouse_id, kardex_id)
          FROM labeled_rows
        ), '[]'::json) AS data
      FROM total
    `);

    const row = result.rows[0];
    return {
      data: row?.data.map(({ lot_quantity, ...diagnostic }) => ({
        ...diagnostic,
        lot_quantity: lot_quantity === null ? null : decodeIntegerTotal(lot_quantity),
      })) ?? [],
      page,
      perPage,
      pageCount: Math.ceil(Number(row?.total ?? 0) / perPage),
    };
  }

  static async getAll(input: GetKardexSchema, companyId: string) {
    const scopedIds = [...input.lotId, ...input.movementId];
    if (input.kardexProductId !== null) scopedIds.push(input.kardexProductId);
    if (scopedIds.some((id) => !idParamsSchema.safeParse({ id }).success)) {
      return { data: [], pageCount: 0 };
    }

    const offset = (input.page - 1) * input.perPage;
    const reference = input.movementReferenceNumber.trim();
    const variantSku = input.variantSku.trim();
    const scope = and(
      eq(kardex.companyId, companyId),
      input.kardexProductId !== null ? eq(products.id, input.kardexProductId) : undefined,
      input.lotId.length > 0
        ? and(inArray(lots.id, input.lotId), eq(lots.warehouseId, kardex.warehouseId))
        : undefined,
      input.movementId.length > 0
        ? inArray(movements.id, input.movementId)
        : undefined
    );

    const advancedTable =
      input.filterFlag === "advancedFilters" ||
      input.filterFlag === "commandFilters";

    const advancedWhere = filterColumns({
      table: kardex,
      filters: input.filters,
      joinOperator: input.joinOperator,
      relatedColumns: {
        movementReferenceNumber: movements.referenceNumber,
        movementNotes: movements.notes,
        productName: products.name,
        variantName: productVariants.name,
        variantSku: productVariants.sku,
        warehouseName: warehouses.name,
        lotNumber: lots.lotNumber,
        responsibleUserName: users.name,
        responsibleUserLastName: users.paternalLastName,
      },
      resolveFilter: ({ id, variant, operator, value }) => {
        if (String(id) !== "variantSku" || variant !== "text" || typeof value !== "string") {
          return undefined;
        }
        if (operator === "iLike") return ilike(productVariants.sku, skuSearchPattern(value));
        if (operator === "notILike") return notIlike(productVariants.sku, skuSearchPattern(value));
        return undefined;
      },
    });

    const where = advancedTable
      ? and(scope, advancedWhere)
      : and(
          scope,

          input.type.length > 0 ? inArray(kardex.type, input.type) : undefined,

          input.reason.length > 0
            ? inArray(kardex.reason, input.reason)
            : undefined,

          input.productId.length > 0
            ? inArray(kardex.productId, input.productId)
            : undefined,

          input.variantId.length > 0
            ? inArray(kardex.variantId, input.variantId)
            : undefined,

          variantSku ? ilike(productVariants.sku, skuSearchPattern(variantSku)) : undefined,

          input.warehouseId.length > 0
            ? inArray(kardex.warehouseId, input.warehouseId)
            : undefined,

          reference
            ? ilike(movements.referenceNumber, `%${reference}%`)
            : undefined,

          filterDateColumn(kardex.createdAt, "isBetween", input.createdAt)
        );

    const columns = {
      ...getTableColumns(kardex),
      productId: products.name,
      variantSku: productVariants.sku,
      warehouseId: warehouses.name,
      lotNumber: lots.lotNumber,
      movementReferenceNumber: movements.referenceNumber,
    };

    const isDefaultHistorySort =
      input.sort.length === 0 ||
      (input.sort.length === 1 && String(input.sort[0]?.id) === "createdAt");
    const requestedOrderBy =
      input.sort.length > 0
        ? input.sort
            .map((item) => {
              const column = columns[item.id as keyof typeof columns];

              if (!column) return null;

              return item.desc ? desc(column) : asc(column);
            })
            .filter((v) => v !== null)
        : [desc(kardex.createdAt)];
    const orderBy = isDefaultHistorySort
      ? [
          asc(kardex.productId),
          asc(kardex.variantId),
          asc(kardex.warehouseId),
          sql`${kardex.sequence} ${input.sort[0]?.desc === false ? sql`ASC` : sql`DESC`} NULLS LAST`,
          desc(kardex.createdAt),
          desc(kardex.id),
        ]
      : [...requestedOrderBy, asc(kardex.id)];

    return db.transaction(async (tx) => {
      const data = await tx
        .select({
          ...historyColumns,

          movementDetailId: movements.id,
          movementReferenceNumber: movements.referenceNumber,
          movementNotes: movements.notes,

          productName: products.name,
          variantName: productVariants.name,
          variantSku: productVariants.sku,

          warehouseName: warehouses.name,

          lotNumber: lots.lotNumber,

          responsibleUserName: users.name,
          responsibleUserLastName: users.paternalLastName,
        })
        .from(kardex)
        .leftJoin(
          movements,
          and(
            eq(kardex.movementId, movements.id),
            eq(movements.companyId, companyId)
          )
        )
        .leftJoin(
          products,
          and(
            eq(kardex.productId, products.id),
            eq(products.companyId, companyId)
          )
        )
        .leftJoin(
          productVariants,
          and(
            eq(kardex.variantId, productVariants.id),
            eq(productVariants.companyId, companyId),
            eq(productVariants.productId, products.id)
          )
        )
        .leftJoin(
          warehouses,
          and(
            eq(kardex.warehouseId, warehouses.id),
            eq(warehouses.companyId, companyId)
          )
        )
        .leftJoin(
          lots,
          and(
            eq(kardex.lotId, lots.id),
            eq(lots.companyId, companyId),
            eq(lots.productId, kardex.productId),
            eq(lots.variantId, kardex.variantId)
          )
        )
        .leftJoin(
          responsibleMembership,
          and(
            eq(movements.responsibleUserId, responsibleMembership.userId),
            eq(responsibleMembership.companyId, companyId)
          )
        )
        .leftJoin(users, eq(responsibleMembership.userId, users.id))
        .where(where)
        .orderBy(...orderBy)
        .limit(input.perPage)
        .offset(offset);

      const total = await tx
        .select({
          count: count(),
        })
        .from(kardex)
        .leftJoin(
          movements,
          and(
            eq(kardex.movementId, movements.id),
            eq(movements.companyId, companyId)
          )
        )
        .leftJoin(
          products,
          and(
            eq(kardex.productId, products.id),
            eq(products.companyId, companyId)
          )
        )
        .leftJoin(
          productVariants,
          and(
            eq(kardex.variantId, productVariants.id),
            eq(productVariants.companyId, companyId),
            eq(productVariants.productId, products.id)
          )
        )
        .leftJoin(
          warehouses,
          and(
            eq(kardex.warehouseId, warehouses.id),
            eq(warehouses.companyId, companyId)
          )
        )
        .leftJoin(
          lots,
          and(
            eq(kardex.lotId, lots.id),
            eq(lots.companyId, companyId),
            eq(lots.productId, kardex.productId),
            eq(lots.variantId, kardex.variantId)
          )
        )
        .leftJoin(
          responsibleMembership,
          and(
            eq(movements.responsibleUserId, responsibleMembership.userId),
            eq(responsibleMembership.companyId, companyId)
          )
        )
        .leftJoin(users, eq(responsibleMembership.userId, users.id))
        .where(where)
        .then((res) => res[0]?.count ?? 0);

      return {
        data,
        pageCount: Math.ceil(total / input.perPage),
      };
    });
  }

  static async getById(id: string, companyId: string) {
    const [entry] = await db
      .select({
        ...historyColumns,

        movementReferenceNumber: movements.referenceNumber,
        movementNotes: movements.notes,

        productName: products.name,
        variantName: productVariants.name,

        warehouseName: warehouses.name,

        lotNumber: lots.lotNumber,

        responsibleUserName: users.name,
        responsibleUserLastName: users.paternalLastName,
      })
      .from(kardex)
      .leftJoin(
        movements,
        and(
          eq(kardex.movementId, movements.id),
          eq(movements.companyId, companyId)
        )
      )
      .leftJoin(
        products,
        and(
          eq(kardex.productId, products.id),
          eq(products.companyId, companyId)
        )
      )
      .leftJoin(
        productVariants,
        and(
          eq(kardex.variantId, productVariants.id),
          eq(productVariants.companyId, companyId),
          eq(productVariants.productId, kardex.productId)
        )
      )
      .leftJoin(
        warehouses,
        and(
          eq(kardex.warehouseId, warehouses.id),
          eq(warehouses.companyId, companyId)
        )
      )
      .leftJoin(
        lots,
        and(
          eq(kardex.lotId, lots.id),
          eq(lots.companyId, companyId),
          eq(lots.productId, kardex.productId),
          eq(lots.variantId, kardex.variantId)
        )
      )
      .leftJoin(
        responsibleMembership,
        and(
          eq(movements.responsibleUserId, responsibleMembership.userId),
          eq(responsibleMembership.companyId, companyId)
        )
      )
      .leftJoin(users, eq(responsibleMembership.userId, users.id))
      .where(and(eq(kardex.id, id), eq(kardex.companyId, companyId)));

    if (!entry) {
      throw new ServiceError("Registro kardex no encontrado");
    }

    return entry;
  }

  static async createEntry(
    tx: DbTransaction,
    {
      companyId,
      movementId,
      movementItemId,
      productId,
      variantId,
      warehouseId,
      lotId,
      type,
      reason,
      quantity,
      unitCostCents,
      totalCostCents: explicitTotalCostCents,
      isEntry,
      previousBalanceQuantity,
    }: {
      companyId: string;
      movementId: string;
      movementItemId: string;
      productId: string;
      variantId: string;
      warehouseId: string;
      lotId?: string | null;
      type: (typeof kardex.$inferInsert)["type"];
      reason: (typeof kardex.$inferInsert)["reason"];
      quantity: number;
      unitCostCents: number;
      totalCostCents?: bigint;
      isEntry: boolean;
      previousBalanceQuantity?: number;
    }
  ) {
    const inventoryKey = and(
      eq(kardex.companyId, companyId),
      eq(kardex.productId, productId),
      eq(kardex.variantId, variantId),
      eq(kardex.warehouseId, warehouseId)
    );
    const [stockRow] = await tx
      .update(stock)
      .set({ kardexSequence: sql`${stock.kardexSequence} + 1` })
      .where(
        and(
          eq(stock.companyId, companyId),
          eq(stock.productId, productId),
          eq(stock.variantId, variantId),
          eq(stock.warehouseId, warehouseId)
        )
      )
      .returning({ sequence: stock.kardexSequence });
    if (!stockRow) throw new ServiceError("Stock no encontrado");

    const [lastEntry] = await tx
      .select()
      .from(kardex)
      .where(and(inventoryKey, sql`${kardex.sequence} IS NOT NULL`))
      .orderBy(desc(kardex.sequence))
      .limit(1);

    const previousQuantity =
      previousBalanceQuantity ?? lastEntry?.balanceQuantity ?? 0;

    const previousBalanceValue = lastEntry?.balanceValueCents ?? BigInt(0);
    const transfersValue = (explicitTotalCostCents ?? BigInt(0)) > BigInt(0);

    if (
      hasUnknownPositiveValue(previousQuantity, previousBalanceValue) &&
      (unitCostCents > 0 || transfersValue)
    ) {
      if (!lastEntry) {
        throw new KardexUnvaluedBalanceError(
          "No se puede registrar costo sobre stock con kardex sin secuencia y saldo monetario inicial aprobado"
        );
      }
      const [item] = await tx
        .select({ productName: products.name, variantName: productVariants.name })
        .from(productVariants)
        .innerJoin(
          products,
          and(eq(products.id, productVariants.productId), eq(products.companyId, companyId))
        )
        .where(
          and(
            eq(productVariants.companyId, companyId),
            eq(productVariants.productId, productId),
            eq(productVariants.id, variantId)
          )
        );
      const label = item ? ` de «${item.productName} · ${item.variantName}»` : "";
      throw new KardexUnvaluedBalanceError(
        `El almacén de ${isEntry ? "destino" : "origen"} tiene existencias${label} sin valoración. Revisa el saldo en el Kardex.`
      );
    }

    if (!isEntry && previousQuantity < quantity) {
      throw new ServiceError("Stock insuficiente para realizar la salida");
    }

    const entryQuantity = isEntry ? quantity : 0;

    const exitQuantity = isEntry ? 0 : quantity;

    const balanceQuantity = isEntry
      ? previousQuantity + quantity
      : previousQuantity - quantity;

    const totalCostCents = isEntry
      ? (explicitTotalCostCents ?? BigInt(quantity) * BigInt(unitCostCents))
      : getMovementCostCents(quantity, previousQuantity, previousBalanceValue);
    const appliedUnitCostCents = isEntry
      ? unitCostCents
      : getWeightedAverageUnitCostCents(quantity, totalCostCents);

    const balanceValueCents = isEntry
      ? previousBalanceValue + totalCostCents
      : previousBalanceValue - totalCostCents;

    const [entry] = await tx
      .insert(kardex)
      .values({
        companyId,
        movementId,
        movementItemId,
        productId,
        variantId,
        warehouseId,
        lotId: lotId ?? null,
        type,
        reason,
        sequence: stockRow.sequence,
        entryQuantity,
        exitQuantity,
        balanceQuantity,
        unitCostCents: appliedUnitCostCents,
        totalCostCents,
        balanceValueCents,
      })
      .returning();

    return entry;
  }

  static async getProductHistory(productId: string, companyId: string) {
    return db
      .select({
        ...historyColumns,

        movementReferenceNumber: movements.referenceNumber,

        warehouseName: warehouses.name,

        variantName: productVariants.name,
      })
      .from(kardex)
      .leftJoin(
        movements,
        and(
          eq(kardex.movementId, movements.id),
          eq(movements.companyId, companyId)
        )
      )
      .leftJoin(
        productVariants,
        and(
          eq(kardex.variantId, productVariants.id),
          eq(productVariants.companyId, companyId),
          eq(productVariants.productId, kardex.productId)
        )
      )
      .leftJoin(
        warehouses,
        and(
          eq(kardex.warehouseId, warehouses.id),
          eq(warehouses.companyId, companyId)
        )
      )
      .where(
        and(eq(kardex.productId, productId), eq(kardex.companyId, companyId))
      )
      .orderBy(
        asc(kardex.variantId),
        asc(kardex.warehouseId),
        sql`${kardex.sequence} DESC NULLS LAST`,
        desc(kardex.createdAt),
        desc(kardex.id)
      );
  }

  static async getWarehouseHistory(warehouseId: string, companyId: string) {
    return db
      .select({
        ...historyColumns,

        productName: products.name,

        variantName: productVariants.name,
      })
      .from(kardex)
      .leftJoin(
        products,
        and(
          eq(kardex.productId, products.id),
          eq(products.companyId, companyId)
        )
      )
      .leftJoin(
        productVariants,
        and(
          eq(kardex.variantId, productVariants.id),
          eq(productVariants.companyId, companyId),
          eq(productVariants.productId, kardex.productId)
        )
      )
      .where(
        and(
          eq(kardex.warehouseId, warehouseId),
          eq(kardex.companyId, companyId)
        )
      )
      .orderBy(
        asc(kardex.productId),
        asc(kardex.variantId),
        sql`${kardex.sequence} DESC NULLS LAST`,
        desc(kardex.createdAt),
        desc(kardex.id)
      );
  }

  static async getMovementHistory(movementId: string, companyId: string) {
    return db
      .select({
        ...historyColumns,

        productName: products.name,

        variantName: productVariants.name,

        warehouseName: warehouses.name,
      })
      .from(kardex)
      .leftJoin(
        products,
        and(
          eq(kardex.productId, products.id),
          eq(products.companyId, companyId)
        )
      )
      .leftJoin(
        productVariants,
        and(
          eq(kardex.variantId, productVariants.id),
          eq(productVariants.companyId, companyId),
          eq(productVariants.productId, kardex.productId)
        )
      )
      .leftJoin(
        warehouses,
        and(
          eq(kardex.warehouseId, warehouses.id),
          eq(warehouses.companyId, companyId)
        )
      )
      .where(
        and(eq(kardex.movementId, movementId), eq(kardex.companyId, companyId))
      )
      .orderBy(
        asc(kardex.productId),
        asc(kardex.variantId),
        asc(kardex.warehouseId),
        sql`${kardex.sequence} DESC NULLS LAST`,
        desc(kardex.createdAt),
        desc(kardex.id)
      );
  }
}
