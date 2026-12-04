import {
  and,
  asc,
  count,
  desc,
  eq,
  getTableColumns,
  gte,
  inArray,
  lte,
} from "drizzle-orm";

import { filterColumns } from "@/lib/filter-columns";
import { GetMovementItemsSchema } from "@/models/movement-items/schemas";
import { db } from "@/server/db";
import {
  lots,
  movementItems,
  products,
  productVariants,
} from "@/server/db/schema";

export abstract class MovementItemsService {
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

    const where = advancedTable
      ? and(
          eq(movementItems.companyId, companyId),
          eq(movementItems.movementId, movementId),
          advancedWhere
        )
      : and(
          eq(movementItems.companyId, companyId),
          eq(movementItems.movementId, movementId),
          input.productId.length > 0
            ? inArray(movementItems.productId, input.productId)
            : undefined,
          input.variantId.length > 0
            ? inArray(movementItems.variantId, input.variantId)
            : undefined,
          input.lotId.length > 0
            ? inArray(movementItems.lotId, input.lotId)
            : undefined,
          input.createdAt.length > 0
            ? and(
                input.createdAt[0]
                  ? gte(
                      movementItems.createdAt,
                      (() => {
                        const date = new Date(input.createdAt[0]);
                        date.setHours(0, 0, 0, 0);
                        return date;
                      })()
                    )
                  : undefined,
                input.createdAt[1]
                  ? lte(
                      movementItems.createdAt,
                      (() => {
                        const date = new Date(input.createdAt[1]);
                        date.setHours(23, 59, 59, 999);
                        return date;
                      })()
                    )
                  : undefined
              )
            : undefined
        );

    const columns = getTableColumns(movementItems);

    const orderBy =
      input.sort.length > 0
        ? input.sort
            .map((item) => {
              const column =
                (item.id as string) === "productName"
                  ? products.name
                  : (item.id as string) === "variantName"
                    ? productVariants.name
                    : (item.id as string) === "lotNumber"
                      ? lots.lotNumber
                      : columns[item.id as keyof typeof columns];

              if (!column) return null;

              return item.desc ? desc(column) : asc(column);
            })
            .filter((v) => v !== null)
        : [desc(movementItems.createdAt)];

    return db.transaction(async (tx) => {
      const data = await tx
        .select({
          ...getTableColumns(movementItems),
          productName: products.name,
          variantName: productVariants.name,
          lotNumber: lots.lotNumber,
        })
        .from(movementItems)
        .leftJoin(
          products,
          and(
            eq(movementItems.productId, products.id),
            eq(products.companyId, companyId)
          )
        )
        .leftJoin(
          productVariants,
          and(
            eq(movementItems.variantId, productVariants.id),
            eq(productVariants.companyId, companyId),
            eq(productVariants.productId, movementItems.productId)
          )
        )
        .leftJoin(
          lots,
          and(
            eq(movementItems.lotId, lots.id),
            eq(lots.companyId, companyId),
            eq(lots.productId, movementItems.productId),
            eq(lots.variantId, movementItems.variantId)
          )
        )
        .where(where)
        .orderBy(...orderBy, asc(movementItems.id))
        .limit(input.perPage)
        .offset(offset);

      const total = await tx
        .select({ count: count() })
        .from(movementItems)
        .leftJoin(
          products,
          and(
            eq(movementItems.productId, products.id),
            eq(products.companyId, companyId)
          )
        )
        .leftJoin(
          productVariants,
          and(
            eq(movementItems.variantId, productVariants.id),
            eq(productVariants.companyId, companyId),
            eq(productVariants.productId, movementItems.productId)
          )
        )
        .leftJoin(
          lots,
          and(
            eq(movementItems.lotId, lots.id),
            eq(lots.companyId, companyId),
            eq(lots.productId, movementItems.productId),
            eq(lots.variantId, movementItems.variantId)
          )
        )
        .where(where)
        .then((res) => res[0]?.count ?? 0);

      return {
        data,
        pageCount: Math.ceil(total / input.perPage),
      };
    });
  }
}
