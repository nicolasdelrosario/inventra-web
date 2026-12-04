import {
  and,
  asc,
  count,
  desc,
  eq,
  getTableColumns,
  ilike,
} from "drizzle-orm";

import { ServiceError } from "@/core/errors";
import { filterColumns } from "@/lib/filter-columns";
import { filterDateColumn } from "@/lib/filter-date-column";
import {
  CreateUnitOfMeasureSchema,
  GetUnitsOfMeasureSchema,
  UpdateUnitOfMeasureSchema,
} from "@/models/units-of-measure/schemas";
import { db } from "@/server/db";
import { unitsOfMeasure } from "@/server/db/schema";

export abstract class UnitsOfMeasureService {
  static async get(companyId: string) {
    return db
      .select()
      .from(unitsOfMeasure)
      .where(
        and(
          eq(unitsOfMeasure.companyId, companyId),
          eq(unitsOfMeasure.isActive, true)
        )
      )
      .orderBy(asc(unitsOfMeasure.name));
  }

  static async getAll(input: GetUnitsOfMeasureSchema, companyId: string) {
    const offset = (input.page - 1) * input.perPage;

    const advancedTable =
      input.filterFlag === "advancedFilters" ||
      input.filterFlag === "commandFilters";

    const advancedWhere = filterColumns({
      table: unitsOfMeasure,
      filters: input.filters,
      joinOperator: input.joinOperator,
    });

    const where = advancedTable
      ? and(eq(unitsOfMeasure.companyId, companyId), advancedWhere)
      : and(
          eq(unitsOfMeasure.companyId, companyId),

          input.name
            ? ilike(unitsOfMeasure.name, `%${input.name}%`)
            : undefined,

          input.symbol
            ? ilike(unitsOfMeasure.symbol, `%${input.symbol}%`)
            : undefined,

          input.isActive
            ? eq(unitsOfMeasure.isActive, input.isActive === "true")
            : undefined,

          filterDateColumn(unitsOfMeasure.createdAt, "isBetween", input.createdAt)
        );

    const columns = getTableColumns(unitsOfMeasure);

    const orderBy =
      input.sort.length > 0
        ? input.sort
            .map((item) => {
              const column = columns[item.id as keyof typeof columns];
              if (!column) return null;

              return item.desc ? desc(column) : asc(column);
            })
            .filter((v) => v !== null)
        : [desc(unitsOfMeasure.createdAt)];

    return db.transaction(async (tx) => {
      const data = await tx
        .select({
          ...getTableColumns(unitsOfMeasure),
        })
        .from(unitsOfMeasure)
        .limit(input.perPage)
        .offset(offset)
        .where(where)
        .orderBy(...orderBy, asc(unitsOfMeasure.id));

      const total = await tx
        .select({ count: count() })
        .from(unitsOfMeasure)
        .where(where)
        .then((res) => res[0]?.count ?? 0);

      return {
        data,
        pageCount: Math.ceil(total / input.perPage),
      };
    });
  }

  static async create(data: CreateUnitOfMeasureSchema, companyId: string) {
    const [created] = await db
      .insert(unitsOfMeasure)
      .values({ ...data, companyId })
      .returning();

    return created;
  }

  static async update(
    unitOfMeasureId: string,
    data: UpdateUnitOfMeasureSchema,
    companyId: string
  ) {
    const [updated] = await db
      .update(unitsOfMeasure)
      .set(data)
      .where(
        and(
          eq(unitsOfMeasure.id, unitOfMeasureId),
          eq(unitsOfMeasure.companyId, companyId)
        )
      )
      .returning();

    if (!updated) throw new ServiceError("Unidad de medida no encontrada");

    return updated;
  }

  static async delete(unitOfMeasureId: string, companyId: string) {
    const [deleted] = await db
      .delete(unitsOfMeasure)
      .where(
        and(
          eq(unitsOfMeasure.id, unitOfMeasureId),
          eq(unitsOfMeasure.companyId, companyId)
        )
      )
      .returning();

    if (!deleted) throw new ServiceError("Unidad de medida no encontrada");

    return deleted;
  }
}
