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
import { alias } from "drizzle-orm/pg-core";

import { TagEntityType } from "@/core/constants";
import { ServiceError } from "@/core/errors";
import { filterColumns } from "@/lib/filter-columns";
import {
  CreateCategorySchema,
  GetCategoriesSchema,
  UpdateCategorySchema,
} from "@/models/categories/schemas";
import { filterEntityTags } from "@/models/taggings/filter";
import { db } from "@/server/db";
import { categories, taggings, tags } from "@/server/db/schema";

export abstract class CategoriesService {
  static async get(companyId: string) {
    return db
      .select()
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
      resolveFilter: (filter) =>
        filterEntityTags(
          filter,
          categories.id,
          TagEntityType.CATEGORY,
          companyId
        ),
      relatedColumns: { parentName: parentCategory.name },
    });

    const where = advancedTable
      ? and(eq(categories.companyId, companyId), advancedWhere)
      : and(
          eq(categories.companyId, companyId),

          input.name ? ilike(categories.name, `%${input.name}%`) : undefined,
          input.description
            ? ilike(categories.description, `%${input.description}%`)
            : undefined,

          input.isActive
            ? eq(categories.isActive, input.isActive === "true")
            : undefined,

          input.parentId ? eq(categories.parentId, input.parentId) : undefined,

          input.parentName
            ? ilike(parentCategory.name, `%${input.parentName}%`)
            : undefined,

          input.tagIds.length > 0
            ? inArray(
                categories.id,
                db
                  .select({ id: taggings.entityId })
                  .from(taggings)
                  .where(
                    and(
                      eq(taggings.companyId, companyId),
                      eq(taggings.entityType, TagEntityType.CATEGORY),
                      inArray(taggings.tagId, input.tagIds)
                    )
                  )
              )
            : undefined,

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

    const columns = getTableColumns(categories);

    const orderBy =
      input.sort.length > 0
        ? input.sort
            .map((item) => {
              const column =
                (item.id as string) === "parentName"
                  ? parentCategory.name
                  : columns[item.id as keyof typeof columns];

              if (!column) return null;

              return item.desc ? desc(column) : asc(column);
            })
            .filter((v) => v !== null)
        : [desc(categories.createdAt)];

    return db.transaction(async (tx) => {
      const data = await tx
        .select({
          ...getTableColumns(categories),
          parentName: parentCategory.name,
        })
        .from(categories)
        .leftJoin(
          parentCategory,
          and(
            eq(categories.parentId, parentCategory.id),
            eq(parentCategory.companyId, companyId)
          )
        )
        .limit(input.perPage)
        .offset(offset)
        .where(where)
        .orderBy(...orderBy, asc(categories.id));

      const total = await tx
        .select({ count: count() })
        .from(categories)
        .leftJoin(
          parentCategory,
          and(
            eq(categories.parentId, parentCategory.id),
            eq(parentCategory.companyId, companyId)
          )
        )
        .where(where)
        .then((res) => res[0]?.count ?? 0);

      const categoryIds = data.map((c) => c.id);

      const tagsData = categoryIds.length
        ? await tx
            .select({
              entityId: taggings.entityId,
              id: tags.id,
              name: tags.name,
              color: tags.color,
            })
            .from(taggings)
            .innerJoin(
              tags,
              and(eq(taggings.tagId, tags.id), eq(tags.companyId, companyId))
            )
            .where(
              and(
                eq(taggings.companyId, companyId),
                eq(taggings.entityType, TagEntityType.CATEGORY),
                inArray(taggings.entityId, categoryIds)
              )
            )
        : [];

      const tagsByCategory = tagsData.reduce<Record<string, typeof tagsData>>(
        (acc, tag) => {
          acc[tag.entityId] = [...(acc[tag.entityId] ?? []), tag];
          return acc;
        },
        {}
      );

      return {
        data: data.map((c) => ({ ...c, tags: tagsByCategory[c.id] ?? [] })),
        pageCount: Math.ceil(total / input.perPage),
      };
    });
  }

  static async create(data: CreateCategorySchema, companyId: string) {
    const { tagIds, ...values } = data;

    const created = await db.transaction(async (tx) => {
      const tagIdsToSet = tagIds ?? [];
      if (
        new Set(tagIdsToSet).size !== tagIdsToSet.length ||
        (tagIdsToSet.length > 0 &&
          (
            await tx
              .select({ id: tags.id })
              .from(tags)
              .where(
                and(
                  eq(tags.companyId, companyId),
                  inArray(tags.id, tagIdsToSet)
                )
              )
          ).length !== tagIdsToSet.length)
      )
        throw new ServiceError("Referencia no encontrada");
      if (
        values.parentId &&
        !(
          await tx
            .select({ id: categories.id })
            .from(categories)
            .where(
              and(
                eq(categories.id, values.parentId),
                eq(categories.companyId, companyId)
              )
            )
            .limit(1)
        ).length
      )
        throw new ServiceError("Referencia no encontrada");

      const [category] = await tx
        .insert(categories)
        .values({
          ...values,
          companyId,
        })
        .returning();

      if (!category) throw new ServiceError("Error al crear categoría");

      await tx
        .delete(taggings)
        .where(
          and(
            eq(taggings.companyId, companyId),
            eq(taggings.entityId, category.id),
            eq(taggings.entityType, TagEntityType.CATEGORY)
          )
        );
      if (tagIdsToSet.length)
        await tx.insert(taggings).values(
          tagIdsToSet.map((tagId) => ({
            companyId,
            entityId: category.id,
            entityType: TagEntityType.CATEGORY,
            tagId,
          }))
        );

      return category;
    });

    return created;
  }

  static async update(
    id: string,
    data: UpdateCategorySchema,
    companyId: string
  ) {
    const { tagIds, ...values } = data;

    const updated = await db.transaction(async (tx) => {
      const tagIdsToSet = tagIds ?? [];
      if (
        new Set(tagIdsToSet).size !== tagIdsToSet.length ||
        (tagIdsToSet.length > 0 &&
          (
            await tx
              .select({ id: tags.id })
              .from(tags)
              .where(
                and(
                  eq(tags.companyId, companyId),
                  inArray(tags.id, tagIdsToSet)
                )
              )
          ).length !== tagIdsToSet.length)
      )
        throw new ServiceError("Referencia no encontrada");
      if (
        values.parentId &&
        !(
          await tx
            .select({ id: categories.id })
            .from(categories)
            .where(
              and(
                eq(categories.id, values.parentId),
                eq(categories.companyId, companyId)
              )
            )
            .limit(1)
        ).length
      )
        throw new ServiceError("Referencia no encontrada");

      const [category] = await tx
        .update(categories)
        .set(values)
        .where(and(eq(categories.id, id), eq(categories.companyId, companyId)))
        .returning();

      if (!category) throw new ServiceError("Categoria no encontrada");

      await tx
        .delete(taggings)
        .where(
          and(
            eq(taggings.companyId, companyId),
            eq(taggings.entityId, id),
            eq(taggings.entityType, TagEntityType.CATEGORY)
          )
        );
      if (tagIdsToSet.length)
        await tx.insert(taggings).values(
          tagIdsToSet.map((tagId) => ({
            companyId,
            entityId: id,
            entityType: TagEntityType.CATEGORY,
            tagId,
          }))
        );

      return category;
    });

    return updated;
  }

  static async delete(id: string, companyId: string) {
    const [deleted] = await db
      .delete(categories)
      .where(and(eq(categories.id, id), eq(categories.companyId, companyId)))
      .returning();

    if (!deleted) throw new ServiceError("Categoria no encontrada");

    return deleted;
  }
}
