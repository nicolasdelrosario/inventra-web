import {
  and,
  asc,
  count,
  desc,
  eq,
  getTableColumns,
  ilike,
  inArray,
  sql,
} from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";

import { TagEntityType } from "@/core/constants";
import { ServiceError } from "@/core/errors";
import { filterColumns } from "@/lib/filter-columns";
import { filterDateColumn } from "@/lib/filter-date-column";
import { filterReferenceIds } from "@/lib/reference-filters";
import { CategorySelectionChangedError } from "@/models/categories/errors";
import {
  CreateCategorySchema,
  GetCategoriesSchema,
  UpdateCategorySchema,
} from "@/models/categories/schemas";
import { filterEntityTags } from "@/models/taggings/filter";
import { TaggingsService } from "@/models/taggings/mvc/service";
import { db, readSnapshot } from "@/server/db";
import { categories, taggings, tags } from "@/server/db/schema";

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

function lockHierarchy(tx: Transaction, companyId: string) {
  return tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${`category-hierarchy:${companyId.toLowerCase()}`}))`);
}

async function validateParent(
  tx: Transaction,
  companyId: string,
  parentId: string,
  categoryId?: string
) {
  const { rows } = await tx.execute<{ id: string; parent_id: string | null; is_active: boolean }>(sql`
    WITH RECURSIVE ancestors (id, parent_id, is_active) AS (
      SELECT ${categories.id}, ${categories.parentId}, ${categories.isActive}
      FROM ${categories}
      WHERE ${categories.companyId} = ${companyId} AND ${categories.id} = ${parentId}
      UNION
      SELECT ${categories.id}, ${categories.parentId}, ${categories.isActive}
      FROM ${categories}
      INNER JOIN ancestors ON ${categories.id} = ancestors.parent_id
      WHERE ${categories.companyId} = ${companyId}
    )
    SELECT id, parent_id, is_active FROM ancestors
  `);
  const parent = rows.find((row) => row.id === parentId.toLowerCase());
  if (!parent) throw new ServiceError("Referencia no encontrada");
  if (!parent.is_active) throw new ServiceError("Elige una categoría padre activa.");
  if (rows.some((row) => row.id === categoryId?.toLowerCase()))
    throw new ServiceError("Elige un padre que no sea esta categoría ni una de sus subcategorías.");
  if (!rows.some((row) => row.parent_id === null))
    throw new ServiceError("La categoría padre no tiene una jerarquía válida. Elige otra.");
}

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

  static async getParentOptions(companyId: string, categoryId?: string) {
    const scope = sql`${categories.companyId} = ${companyId}
      AND ${categories.id} IS DISTINCT FROM ${categoryId ?? null}::uuid`;
    const { rows } = await db.execute<{ id: string; name: string }>(sql`
      WITH RECURSIVE rooted (id, name, is_active) AS (
        SELECT ${categories.id}, ${categories.name}, ${categories.isActive}
        FROM ${categories}
        WHERE ${scope} AND ${categories.parentId} IS NULL
        UNION ALL
        SELECT ${categories.id}, ${categories.name}, ${categories.isActive}
        FROM ${categories}
        INNER JOIN rooted ON ${categories.parentId} = rooted.id
        WHERE ${scope}
      )
      SELECT id, name FROM rooted WHERE is_active ORDER BY name, id
    `);
    return rows;
  }

  static async getAll(input: GetCategoriesSchema, companyId: string) {
    const parentCategory = alias(categories, "parentCategory");
    const offset = (input.page - 1) * input.perPage;

    const advancedTable =
      input.filterFlag === "advancedFilters" ||
      input.filterFlag === "commandFilters";

    const advancedWhere = filterColumns({
      table: categories,
      filters: advancedTable ? input.filters : [],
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

          filterReferenceIds(categories.parentId, input.parentId),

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
                      filterReferenceIds(taggings.tagId, input.tagIds)
                    )
                  )
              )
            : undefined,

          filterDateColumn(categories.createdAt, "isBetween", input.createdAt)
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

    return readSnapshot(async (tx) => {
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
              isActive: tags.isActive,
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

    return db.transaction(async (tx) => {
      await lockHierarchy(tx, companyId);
      if (values.parentId) await validateParent(tx, companyId, values.parentId);

      const [category] = await tx
        .insert(categories)
        .values({
          ...values,
          companyId,
        })
        .returning();

      if (!category) throw new ServiceError("Error al crear categoría");

      if (tagIds?.length) {
        await TaggingsService.replaceTags(tx, { companyId, entityId: category.id, entityType: TagEntityType.CATEGORY, tagIds });
      }

      return category;
    });
  }

  static async update(
    id: string,
    data: UpdateCategorySchema,
    companyId: string
  ) {
    const { tagIds, ...values } = data;

    return db.transaction(async (tx) => {
      await lockHierarchy(tx, companyId);
      const scope = and(eq(categories.id, id), eq(categories.companyId, companyId));
      if (values.parentId) {
        const [current] = await tx
          .select({ parentId: categories.parentId })
          .from(categories)
          .where(scope);
        if (!current) throw new ServiceError("Categoría no encontrada");
        if (current.parentId !== values.parentId.toLowerCase())
          await validateParent(tx, companyId, values.parentId, id);
      }

      const [category] = await tx
        .update(categories)
        .set(values)
        .where(scope)
        .returning();

      if (!category) throw new ServiceError("Categoría no encontrada");
      if (tagIds !== undefined) {
        await TaggingsService.replaceTags(tx, {
          companyId, entityId: category.id, entityType: TagEntityType.CATEGORY, tagIds: tagIds ?? [],
        });
      }

      return category;
    });
  }

  static async delete(id: string, companyId: string) {
    try {
      const [deleted] = await this.deleteMany([id], companyId);
      return deleted!;
    } catch (error) {
      if (error instanceof CategorySelectionChangedError) {
        throw new ServiceError("Categoría no encontrada");
      }
      throw error;
    }
  }

  static async deleteMany(ids: string[], companyId: string) {
    const selectedIds = [...new Set(ids.map((id) => id.toLowerCase()))];

    return db.transaction(async (tx) => {
      await lockHierarchy(tx, companyId);
      const deleted = await tx
        .delete(categories)
        .where(and(inArray(categories.id, selectedIds), eq(categories.companyId, companyId)))
        .returning();
      if (deleted.length !== selectedIds.length) throw new CategorySelectionChangedError();

      await tx.delete(taggings).where(and(
        eq(taggings.companyId, companyId),
        eq(taggings.entityType, TagEntityType.CATEGORY),
        inArray(taggings.entityId, selectedIds)
      ));
      return deleted;
    });
  }
}
