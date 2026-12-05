import {
  and,
  asc,
  count,
  desc,
  eq,
  getTableColumns,
  inArray,
} from "drizzle-orm";
import type { PgSelect } from "drizzle-orm/pg-core";

import { filterColumns } from "@/lib/filter-columns";
import { filterDateColumn } from "@/lib/filter-date-column";
import { GetMovementItemsSchema } from "@/models/movement-items/schemas";
import { db } from "@/server/db";
import {
  lots,
  movementItems,
  movements,
  products,
  productVariants,
} from "@/server/db/schema";

const itemColumns = getTableColumns(movementItems);
const itemFields = {
  ...itemColumns,
  productName: products.name,
  variantName: productVariants.name,
  variantSku: productVariants.sku,
  lotNumber: lots.lotNumber,
};
const sortableRelations = {
  productId: products.name,
  productName: products.name,
  variantName: productVariants.name,
  variantSku: productVariants.sku,
  lotId: lots.lotNumber,
  lotNumber: lots.lotNumber,
};

function joinMovementItems<T extends PgSelect>(query: T) {
  return query
    .innerJoin(
      movements,
      and(
        eq(movements.id, movementItems.movementId),
        eq(movements.companyId, movementItems.companyId)
      )
    )
    .leftJoin(
      products,
      and(
        eq(products.id, movementItems.productId),
        eq(products.companyId, movementItems.companyId)
      )
    )
    .leftJoin(
      productVariants,
      and(
        eq(productVariants.id, movementItems.variantId),
        eq(productVariants.companyId, movementItems.companyId),
        eq(productVariants.productId, movementItems.productId)
      )
    )
    .leftJoin(
      lots,
      and(
        eq(lots.id, movementItems.lotId),
        eq(lots.companyId, movementItems.companyId),
        eq(lots.productId, movementItems.productId),
        eq(lots.variantId, movementItems.variantId)
      )
    );
}

function movementItemScope(movementId: string, companyId: string) {
  return and(
    eq(movementItems.companyId, companyId),
    eq(movementItems.movementId, movementId)
  );
}

export abstract class MovementItemsService {
  static async getAllByMovement(movementId: string, companyId: string) {
    return joinMovementItems(
      db.select(itemFields).from(movementItems).$dynamic()
    ).where(movementItemScope(movementId, companyId));
  }

  static async getFilterOptions(movementId: string, companyId: string) {
    const rows = await joinMovementItems(
      db
        .selectDistinct({
          productId: products.id,
          productName: products.name,
          productSku: products.sku,
          lotId: lots.id,
          lotNumber: lots.lotNumber,
          variantSku: productVariants.sku,
        })
        .from(movementItems)
        .$dynamic()
    ).where(movementItemScope(movementId, companyId));

    const productLabels = new Map<string, string>();
    const lotLabels = new Map<string, string>();
    for (const row of rows) {
      if (row.productId && row.productName) {
        productLabels.set(
          row.productId,
          [row.productName, row.productSku].filter(Boolean).join(" · ")
        );
      }
      if (row.lotId && row.lotNumber) {
        lotLabels.set(
          row.lotId,
          [row.lotNumber, row.productName, row.variantSku]
            .filter(Boolean)
            .join(" · ")
        );
      }
    }
    const toOptions = (labels: Map<string, string>) =>
      [...labels]
        .map(([value, label]) => ({ value, label }))
        .sort((a, b) =>
          a.label.localeCompare(b.label, "es-PE", { numeric: true })
        );
    return { products: toOptions(productLabels), lots: toOptions(lotLabels) };
  }

  static async getByMovement(
    movementId: string,
    input: GetMovementItemsSchema,
    companyId: string
  ) {
    const offset = (input.page - 1) * input.perPage;

    const advancedTable =
      input.filterFlag === "advancedFilters" ||
      input.filterFlag === "commandFilters";

    const advancedWhere = filterColumns({
      table: movementItems,
      filters: input.filters,
      joinOperator: input.joinOperator,
      relatedColumns: {
        productName: products.name,
        variantName: productVariants.name,
        lotNumber: lots.lotNumber,
      },
    });

    const scope = movementItemScope(movementId, companyId);
    const where = and(
      scope,
      advancedTable
        ? advancedWhere
        : and(
            input.productId.length > 0
              ? inArray(movementItems.productId, input.productId)
              : undefined,
            input.variantId.length > 0
              ? inArray(movementItems.variantId, input.variantId)
              : undefined,
            input.lotId.length > 0
              ? inArray(movementItems.lotId, input.lotId)
              : undefined,
            filterDateColumn(
              movementItems.createdAt,
              "isBetween",
              input.createdAt
            )
          )
    );

    const orderBy =
      input.sort.length > 0
        ? input.sort
            .map((item) => {
              const column = Object.hasOwn(sortableRelations, item.id)
                ? sortableRelations[item.id as keyof typeof sortableRelations]
                : Object.hasOwn(itemColumns, item.id)
                  ? itemColumns[item.id]
                  : undefined;

              if (!column) return null;

              return item.desc ? desc(column) : asc(column);
            })
            .filter((v) => v !== null)
        : [desc(movementItems.createdAt)];

    const [data, [total]] = await Promise.all([
      joinMovementItems(db.select(itemFields).from(movementItems).$dynamic())
        .where(where)
        .orderBy(...orderBy, asc(movementItems.id))
        .limit(input.perPage)
        .offset(offset),
      joinMovementItems(
        db.select({ count: count() }).from(movementItems).$dynamic()
      ).where(where),
    ]);

    return { data, pageCount: Math.ceil((total?.count ?? 0) / input.perPage) };
  }
}
