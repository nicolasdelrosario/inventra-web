import {
  and,
  asc,
  count,
  desc,
  eq,
  getTableColumns,
  ilike,
  inArray,
} from "drizzle-orm";

import { ConflictError, ServiceError } from "@/core/errors";
import { filterColumns } from "@/lib/filter-columns";
import { filterDateColumn } from "@/lib/filter-date-column";
import {
  CreateUnitOfMeasureSchema,
  GetUnitsOfMeasureSchema,
  UpdateUnitOfMeasureSchema,
} from "@/models/units-of-measure/schemas";
import { db, readSnapshot } from "@/server/db";
import { products, unitsOfMeasure } from "@/server/db/schema";
import { getUniqueViolationConstraint } from "@/server/db/utils";

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

function rethrowUnitWriteError(error: unknown): never {
  switch (getUniqueViolationConstraint(error)) {
    case "units_name_company_unique":
      throw new ConflictError("Ya existe una unidad de medida con ese nombre.");
    case "units_symbol_company_unique":
      throw new ConflictError("Ya existe una unidad de medida con esa abreviación.");
  }
  throw error;
}

export async function requireActiveUnitForProduct(tx: Transaction, companyId: string, unitId: string) {
  const [unit] = await tx
    .select({ isActive: unitsOfMeasure.isActive })
    .from(unitsOfMeasure)
    .where(and(eq(unitsOfMeasure.companyId, companyId), eq(unitsOfMeasure.id, unitId)))
    .for("share");
  if (!unit) throw new ServiceError("Referencia no encontrada");
  if (!unit.isActive) throw new ServiceError("Elige una unidad de medida activa.");
}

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
      filters: advancedTable ? input.filters : [],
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

    return readSnapshot(async (tx) => {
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
      .returning()
      .catch(rethrowUnitWriteError);

    if (!created) throw new ServiceError("No se pudo crear la unidad de medida.");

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
      .returning()
      .catch(rethrowUnitWriteError);

    if (!updated) throw new ServiceError("Unidad de medida no encontrada");

    return updated;
  }

  static async delete(unitOfMeasureId: string, companyId: string) {
    const [unit] = await this.deleteMany([unitOfMeasureId], companyId);
    return unit!;
  }

  static async deleteMany(ids: string[], companyId: string) {
    const selectedIds = [...new Set(ids.map((id) => id.toLowerCase()))];
    const scope = and(eq(unitsOfMeasure.companyId, companyId), inArray(unitsOfMeasure.id, selectedIds));
    const notFound = selectedIds.length === 1
      ? "Unidad de medida no encontrada"
      : "Una o más unidades de la selección no están disponibles.";

    return db.transaction(async (tx) => {
      const selected = await tx
        .select({ id: unitsOfMeasure.id })
        .from(unitsOfMeasure)
        .where(scope)
        .orderBy(asc(unitsOfMeasure.id))
        .for("update");
      if (selected.length !== selectedIds.length) throw new ServiceError(notFound);

      // La clave foránea pondría en nulo incluso una referencia histórica de otra empresa.
      const [assigned] = await tx
        .select({ id: products.id })
        .from(products)
        .where(inArray(products.unitOfMeasureId, selectedIds))
        .limit(1);
      if (assigned) {
        throw new ConflictError("La selección incluye una unidad asignada a productos. Puedes desactivarla desde Editar.");
      }
      return tx.delete(unitsOfMeasure).where(scope).returning();
    });
  }
}
