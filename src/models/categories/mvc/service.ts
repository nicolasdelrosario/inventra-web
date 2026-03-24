import {
  and,
  asc,
  count,
  desc,
  eq,
  getTableColumns,
  gte,
  ilike,
  lte,
} from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";

import { ServiceError } from "@/core/errors";
import { filterColumns } from "@/lib/filter-columns";
import {
  CreateCategorySchema,
  GetCategoriesSchema,
  UpdateCategorySchema,
} from "@/models/categories/schemas";
import { db } from "@/server/db";
import { categories } from "@/server/db/schema";

export abstract class CategoriesService {
  static async get(companyId: string) {
    return db
      .select({ id: categories.id, name: categories.name })
      .from(categories)
      .where(
        and(eq(categories.companyId, companyId), eq(categories.isActive, true))
      )
      .orderBy(asc(categories.name));
  }

  static async getAll(input: GetCategoriesSchema, companyId: string) {
    const parentCategory = alias(categories, "parentCategory");
    const offset = (input.page - 1) * input.perPage;

    const advancedTable =
      input.filterFlag === "advancedFilters" ||
      input.filterFlag === "commandFilters";

    const advancedWhere = filterColumns({
      table: categories,
      filters: input.filters,
      joinOperator: input.joinOperator,
    });

    const where = advancedTable
      ? and(eq(categories.companyId, companyId), advancedWhere)
      : and(
          eq(categories.companyId, companyId),

          input.name ? ilike(categories.name, `%${input.name}%`) : undefined,

          input.isActive
            ? eq(categories.isActive, input.isActive === "true")
            : undefined,

          input.parentId ? eq(categories.parentId, input.parentId) : undefined,

          input.createdAt.length > 0
            ? and(
                input.createdAt[0]
                  ? gte(
                      categories.createdAt,
                      (() => {
                        const date = new Date(input.createdAt[0]);
                        date.setHours(0, 0, 0, 0);
                        return date;
                      })()
                    )
                  : undefined,

                input.createdAt[1]
                  ? lte(
                      categories.createdAt,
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

    const orderBy =
      input.sort.length > 0
        ? input.sort.map((item) =>
            item.desc ? desc(categories[item.id]) : asc(categories[item.id])
          )
        : [desc(categories.createdAt)];

    return db.transaction(async (tx) => {
      const data = await tx
        .select({
          ...getTableColumns(categories),
          parentName: parentCategory.name,
        })
        .from(categories)
        .leftJoin(parentCategory, eq(categories.parentId, parentCategory.id))
        .limit(input.perPage)
        .offset(offset)
        .where(where)
        .orderBy(...orderBy);

      const total = await tx
        .select({ count: count() })
        .from(categories)
        .where(where)
        .then((res) => res[0]?.count ?? 0);

      return {
        data,
        pageCount: Math.ceil(total / input.perPage),
      };
    });
  }

  static async create(data: CreateCategorySchema, companyId: string) {
    const [created] = await db
      .insert(categories)
      .values({ ...data, companyId })
      .returning();

    return created;
  }

  static async update(
    categoryId: string,
    data: UpdateCategorySchema,
    companyId: string
  ) {
    const [updated] = await db
      .update(categories)
      .set(data)
      .where(
        and(eq(categories.id, categoryId), eq(categories.companyId, companyId))
      )
      .returning();

    if (!updated) throw new ServiceError("Categoria no encontrada");

    return updated;
  }

  static async delete(categoryId: string, companyId: string) {
    const [deleted] = await db
      .delete(categories)
      .where(
        and(eq(categories.id, categoryId), eq(categories.companyId, companyId))
      )
      .returning();

    if (!deleted) throw new ServiceError("Categoria no encontrada");

    return deleted;
  }
}
