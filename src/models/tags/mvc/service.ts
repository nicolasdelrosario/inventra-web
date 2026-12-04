import {
  and,
  asc,
  count,
  desc,
  eq,
  getTableColumns,
  gte,
  ilike,
  inArray,
  lte,
} from "drizzle-orm";

import { ServiceError } from "@/core/errors";
import { filterColumns } from "@/lib/filter-columns";
import {
  CreateTagSchema,
  GetTagsSchema,
  UpdateTagSchema,
} from "@/models/tags/schemas";
import { db } from "@/server/db";
import { tags } from "@/server/db/schema";

export abstract class TagsService {
  static async get(companyId: string) {
    return db
      .select()
      .from(tags)
      .where(and(eq(tags.companyId, companyId), eq(tags.isActive, true)))
      .orderBy(asc(tags.name));
  }

  static async getAll(input: GetTagsSchema, companyId: string) {
    const offset = (input.page - 1) * input.perPage;

    const advancedTable =
      input.filterFlag === "advancedFilters" ||
      input.filterFlag === "commandFilters";

    const advancedWhere = filterColumns({
      table: tags,
      filters: input.filters,
      joinOperator: input.joinOperator,
    });

    const where = advancedTable
      ? and(eq(tags.companyId, companyId), advancedWhere)
      : and(
          eq(tags.companyId, companyId),

          input.name ? ilike(tags.name, `%${input.name}%`) : undefined,

          input.color && input.color.length > 0
            ? inArray(tags.color, input.color)
            : undefined,

          input.isActive
            ? eq(tags.isActive, input.isActive === "true")
            : undefined,

          input.createdAt.length > 0
            ? and(
                input.createdAt[0]
                  ? gte(
                      tags.createdAt,
                      (() => {
                        const date = new Date(input.createdAt[0]);
                        date.setHours(0, 0, 0, 0);
                        return date;
                      })()
                    )
                  : undefined,

                input.createdAt[1]
                  ? lte(
                      tags.createdAt,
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

    const columns = getTableColumns(tags);

    const orderBy =
      input.sort.length > 0
        ? input.sort
            .map((item) => {
              const column = columns[item.id as keyof typeof columns];
              if (!column) return null;

              return item.desc ? desc(column) : asc(column);
            })
            .filter((v) => v !== null)
        : [desc(tags.createdAt)];

    return db.transaction(async (tx) => {
      const data = await tx
        .select({
          ...getTableColumns(tags),
        })
        .from(tags)
        .limit(input.perPage)
        .offset(offset)
        .where(where)
        .orderBy(...orderBy, asc(tags.id));

      const total = await tx
        .select({ count: count() })
        .from(tags)
        .where(where)
        .then((res) => res[0]?.count ?? 0);

      return {
        data,
        pageCount: Math.ceil(total / input.perPage),
      };
    });
  }

  static async create(data: CreateTagSchema, companyId: string) {
    const [created] = await db
      .insert(tags)
      .values({ ...data, companyId })
      .returning();

    return created;
  }

  static async update(id: string, data: UpdateTagSchema, companyId: string) {
    const [updated] = await db
      .update(tags)
      .set(data)
      .where(and(eq(tags.id, id), eq(tags.companyId, companyId)))
      .returning();

    if (!updated) throw new ServiceError("Etiqueta no encontrada");

    return updated;
  }

  static async delete(id: string, companyId: string) {
    const [deleted] = await db
      .delete(tags)
      .where(and(eq(tags.id, id), eq(tags.companyId, companyId)))
      .returning();

    if (!deleted) throw new ServiceError("Etiqueta no encontrada");

    return deleted;
  }
}
