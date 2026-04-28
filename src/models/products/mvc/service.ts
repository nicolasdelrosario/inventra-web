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

import { TagEntityType } from "@/core/constants";
import { ServiceError } from "@/core/errors";
import { filterColumns } from "@/lib/filter-columns";
import { solesToCents } from "@/lib/money";
import {
  CreateProductSchema,
  GetProductsSchema,
  UpdateProductSchema,
} from "@/models/products/schemas";
import { TaggingsService } from "@/models/taggings/mvc/service";
import { db } from "@/server/db";
import {
  categories,
  products,
  taggings,
  tags,
  unitsOfMeasure,
} from "@/server/db/schema";

export abstract class ProductsService {
  static async get(companyId: string) {
    return db
      .select()
      .from(products)
      .where(
        and(eq(products.companyId, companyId), eq(products.isActive, true))
      );
  }

  static async getAll(input: GetProductsSchema, companyId: string) {
    const offset = (input.page - 1) * input.perPage;

    const advancedTable =
      input.filterFlag === "advancedFilters" ||
      input.filterFlag === "commandFilters";

    const advancedWhere = filterColumns({
      table: products,
      filters: input.filters,
      joinOperator: input.joinOperator,
    });

    const where = advancedTable
      ? and(eq(products.companyId, companyId), advancedWhere)
      : and(
          eq(products.companyId, companyId),

          input.name ? ilike(products.name, `%${input.name}%`) : undefined,

          input.description
            ? ilike(products.description, `%${input.description}%`)
            : undefined,

          input.sku ? ilike(products.sku, `%${input.sku}%`) : undefined,

          input.hasVariants
            ? eq(products.hasVariants, input.hasVariants === "true")
            : undefined,

          input.hasLots
            ? eq(products.hasLots, input.hasLots === "true")
            : undefined,

          input.isActive
            ? eq(products.isActive, input.isActive === "true")
            : undefined,

          input.costPriceCents.length > 0
            ? and(
                input.costPriceCents[0]
                  ? gte(
                      products.costPriceCents,
                      solesToCents(input.costPriceCents[0])
                    )
                  : undefined,
                input.costPriceCents[1]
                  ? lte(
                      products.costPriceCents,
                      solesToCents(input.costPriceCents[1])
                    )
                  : undefined
              )
            : undefined,

          input.salePriceCents.length > 0
            ? and(
                input.salePriceCents[0]
                  ? gte(
                      products.salePriceCents,
                      solesToCents(input.salePriceCents[0])
                    )
                  : undefined,
                input.salePriceCents[1]
                  ? lte(
                      products.salePriceCents,
                      solesToCents(input.salePriceCents[1])
                    )
                  : undefined
              )
            : undefined,

          input.categoryId.length > 0
            ? inArray(products.categoryId, input.categoryId)
            : undefined,

          input.unitOfMeasureId.length > 0
            ? inArray(products.unitOfMeasureId, input.unitOfMeasureId)
            : undefined,

          input.tagIds.length > 0
            ? inArray(
                products.id,
                db
                  .select({ id: taggings.entityId })
                  .from(taggings)
                  .where(
                    and(
                      eq(taggings.companyId, companyId),
                      eq(taggings.entityType, TagEntityType.PRODUCT),
                      inArray(taggings.tagId, input.tagIds)
                    )
                  )
              )
            : undefined,

          input.createdAt.length > 0
            ? and(
                input.createdAt[0]
                  ? gte(
                      products.createdAt,
                      (() => {
                        const date = new Date(input.createdAt[0]);
                        date.setHours(0, 0, 0, 0);
                        return date;
                      })()
                    )
                  : undefined,
                input.createdAt[1]
                  ? lte(
                      products.createdAt,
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

    const columns = getTableColumns(products);

    const orderBy =
      input.sort.length > 0
        ? input.sort
            .map((item) => {
              const column =
                (item.id as string) === "categoryName"
                  ? categories.name
                  : (item.id as string) === "unitOfMeasureName"
                    ? unitsOfMeasure.name
                    : columns[item.id as keyof typeof columns];

              if (!column) return null;

              return item.desc ? desc(column) : asc(column);
            })
            .filter((v) => v !== null)
        : [desc(products.createdAt)];

    return db.transaction(async (tx) => {
      const data = await tx
        .select({
          ...getTableColumns(products),
          categoryName: categories.name,
          unitOfMeasureName: unitsOfMeasure.name,
        })
        .from(products)
        .leftJoin(categories, eq(products.categoryId, categories.id))
        .leftJoin(
          unitsOfMeasure,
          eq(products.unitOfMeasureId, unitsOfMeasure.id)
        )
        .limit(input.perPage)
        .offset(offset)
        .where(where)
        .orderBy(...orderBy);

      const total = await tx
        .select({ count: count() })
        .from(products)
        .where(where)
        .then((res) => res[0]?.count ?? 0);

      const productIds = data.map((p) => p.id);

      const tagsData = productIds.length
        ? await tx
            .select({
              entityId: taggings.entityId,
              id: tags.id,
              name: tags.name,
              color: tags.color,
            })
            .from(taggings)
            .innerJoin(tags, eq(taggings.tagId, tags.id))
            .where(
              and(
                eq(taggings.companyId, companyId),
                eq(taggings.entityType, TagEntityType.PRODUCT),
                inArray(taggings.entityId, productIds)
              )
            )
        : [];

      const tagsByProduct = tagsData.reduce<Record<string, typeof tagsData>>(
        (acc, tag) => {
          acc[tag.entityId] = [...(acc[tag.entityId] ?? []), tag];
          return acc;
        },
        {}
      );

      return {
        data: data.map((p) => ({ ...p, tags: tagsByProduct[p.id] ?? [] })),
        pageCount: Math.ceil(total / input.perPage),
      };
    });
  }

  static async getById(id: string, companyId: string) {
    const [product] = await db
      .select({
        ...getTableColumns(products),
        categoryName: categories.name,
        unitOfMeasureName: unitsOfMeasure.name,
      })
      .from(products)
      .leftJoin(categories, eq(products.categoryId, categories.id))
      .leftJoin(unitsOfMeasure, eq(products.unitOfMeasureId, unitsOfMeasure.id))
      .where(and(eq(products.id, id), eq(products.companyId, companyId)));

    if (!product) throw new ServiceError("Producto no encontrado");

    const tagsData = await db
      .select({
        id: tags.id,
        entityId: taggings.entityId,
        name: tags.name,
        color: tags.color,
      })
      .from(taggings)
      .innerJoin(tags, eq(taggings.tagId, tags.id))
      .where(
        and(
          eq(taggings.companyId, companyId),
          eq(taggings.entityType, TagEntityType.PRODUCT),
          eq(taggings.entityId, id)
        )
      );

    return { ...product, tags: tagsData };
  }

  static async create(data: CreateProductSchema, companyId: string) {
    const { tagIds, ...values } = data;

    const created = await db.transaction(async (tx) => {
      const [product] = await tx
        .insert(products)
        .values({
          ...values,
          companyId,
        })
        .returning();

      if (!product) throw new ServiceError("Error al crear producto");

      await TaggingsService.replaceTags({
        companyId,
        entityId: product.id,
        entityType: TagEntityType.PRODUCT,
        tagIds: tagIds ?? [],
      });

      return product;
    });

    return created;
  }

  static async update(
    id: string,
    data: UpdateProductSchema,
    companyId: string
  ) {
    const { tagIds, ...values } = data;

    const updated = await db.transaction(async (tx) => {
      const [product] = await tx
        .update(products)
        .set(values)
        .where(and(eq(products.id, id), eq(products.companyId, companyId)))
        .returning();

      if (!product) throw new ServiceError("Producto no encontrado");

      await TaggingsService.replaceTags({
        companyId,
        entityId: id,
        entityType: TagEntityType.PRODUCT,
        tagIds: tagIds ?? [],
      });

      return product;
    });

    return updated;
  }

  static async delete(id: string, companyId: string) {
    const [deleted] = await db
      .delete(products)
      .where(and(eq(products.id, id), eq(products.companyId, companyId)))
      .returning();

    if (!deleted) throw new ServiceError("Producto no encontrado");

    return deleted;
  }
}
