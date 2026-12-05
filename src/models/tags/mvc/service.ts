import {
  and,
  asc,
  count,
  desc,
  eq,
  exists,
  getTableColumns,
  ilike,
  inArray,
  notInArray,
  or,
} from "drizzle-orm";

import { TagEntityType } from "@/core/constants";
import { ConflictError, ServiceError } from "@/core/errors";
import { colorOptions } from "@/lib/colors";
import { filterColumns } from "@/lib/filter-columns";
import { filterDateColumn } from "@/lib/filter-date-column";
import {
  CreateTagSchema,
  GetTagsSchema,
  UpdateTagSchema,
} from "@/models/tags/schemas";
import { db, readSnapshot } from "@/server/db";
import { categories, products, taggings, tags } from "@/server/db/schema";
import { getUniqueViolationConstraint } from "@/server/db/utils";

function rethrowTagWriteError(error: unknown): never {
  if (getUniqueViolationConstraint(error) === "tags_name_company_unique") {
    throw new ConflictError("Ya existe una etiqueta con ese nombre.");
  }
  throw error;
}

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
      filters: advancedTable ? input.filters : [],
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

          filterDateColumn(tags.createdAt, "isBetween", input.createdAt)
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

    return readSnapshot(async (tx) => {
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
      .returning()
      .catch(rethrowTagWriteError);

    if (!created) throw new ServiceError("No se pudo crear la etiqueta.");
    return created;
  }

  static async update(id: string, data: UpdateTagSchema, companyId: string) {
    const color = data.color.trim();
    const inPalette = colorOptions.some(({ value }) => value === color);
    const [updated] = await db
      .update(tags)
      .set({ ...data, color: inPalette ? color : data.color })
      .where(and(
        eq(tags.id, id),
        eq(tags.companyId, companyId),
        inPalette ? undefined : eq(tags.color, data.color)
      ))
      .returning()
      .catch(rethrowTagWriteError);

    if (!updated) {
      throw new ServiceError(inPalette ? "Etiqueta no encontrada" : "Selecciona un color de la paleta.");
    }

    return updated;
  }

  static async delete(id: string, companyId: string) {
    const [deleted] = await this.deleteMany([id], companyId);
    return deleted!;
  }

  static async deleteMany(ids: string[], companyId: string) {
    const selectedIds = [...new Set(ids.map((id) => id.toLowerCase()))];
    const scope = and(inArray(tags.id, selectedIds), eq(tags.companyId, companyId));
    const notFound = selectedIds.length === 1
      ? "Etiqueta no encontrada"
      : "Una o más etiquetas de la selección no están disponibles.";

    return db.transaction(async (tx) => {
      const selected = await tx.select({ id: tags.id }).from(tags).where(scope)
        .orderBy(asc(tags.id)).for("update");
      if (selected.length !== selectedIds.length) throw new ServiceError(notFound);

      // Las asociaciones antiguas pueden apuntar a productos o categorías ya eliminados.
      const [assigned] = await tx.select({ id: taggings.id }).from(taggings)
        .where(and(
          inArray(taggings.tagId, selectedIds),
          or(
            and(eq(taggings.entityType, TagEntityType.PRODUCT), exists(
              tx.select({ id: products.id }).from(products).where(eq(products.id, taggings.entityId))
            )),
            and(eq(taggings.entityType, TagEntityType.CATEGORY), exists(
              tx.select({ id: categories.id }).from(categories).where(eq(categories.id, taggings.entityId))
            )),
            notInArray(taggings.entityType, [TagEntityType.PRODUCT, TagEntityType.CATEGORY])
          )
        )).limit(1);
      if (assigned) {
        throw new ConflictError("La selección incluye una etiqueta asignada. Puedes desactivarla desde Editar.");
      }
      return tx.delete(tags).where(scope).returning();
    });
  }
}
