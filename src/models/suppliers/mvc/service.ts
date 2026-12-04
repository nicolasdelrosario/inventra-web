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

import { ServiceError } from "@/core/errors";
import { filterColumns } from "@/lib/filter-columns";
import {
  CreateSupplierSchema,
  GetSuppliersSchema,
  UpdateSupplierSchema,
} from "@/models/suppliers/schemas";
import { db } from "@/server/db";
import { suppliers } from "@/server/db/schema";

export abstract class SuppliersService {
  static async get(companyId: string) {
    return db
      .select()
      .from(suppliers)
      .where(
        and(eq(suppliers.companyId, companyId), eq(suppliers.isActive, true))
      )
      .orderBy(asc(suppliers.name));
  }

  static async getAll(input: GetSuppliersSchema, companyId: string) {
    const offset = (input.page - 1) * input.perPage;

    const advancedTable =
      input.filterFlag === "advancedFilters" ||
      input.filterFlag === "commandFilters";

    const advancedWhere = filterColumns({
      table: suppliers,
      filters: input.filters,
      joinOperator: input.joinOperator,
    });

    const where = advancedTable
      ? and(eq(suppliers.companyId, companyId), advancedWhere)
      : and(
          eq(suppliers.companyId, companyId),

          input.name ? ilike(suppliers.name, `%${input.name}%`) : undefined,

          input.contact
            ? ilike(suppliers.contact, `%${input.contact}%`)
            : undefined,

          input.ruc ? ilike(suppliers.ruc, `%${input.ruc}%`) : undefined,

          input.email ? ilike(suppliers.email, `%${input.email}%`) : undefined,

          input.phone ? ilike(suppliers.phone, `%${input.phone}%`) : undefined,

          input.address
            ? ilike(suppliers.address, `%${input.address}%`)
            : undefined,

          input.isActive
            ? eq(suppliers.isActive, input.isActive === "true")
            : undefined,

          input.createdAt.length > 0
            ? and(
                input.createdAt[0]
                  ? gte(
                      suppliers.createdAt,
                      (() => {
                        const date = new Date(input.createdAt[0]);
                        date.setHours(0, 0, 0, 0);
                        return date;
                      })()
                    )
                  : undefined,

                input.createdAt[1]
                  ? lte(
                      suppliers.createdAt,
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

    const columns = getTableColumns(suppliers);

    const orderBy =
      input.sort.length > 0
        ? input.sort
            .map((item) => {
              const column = columns[item.id as keyof typeof columns];
              if (!column) return null;

              return item.desc ? desc(column) : asc(column);
            })
            .filter((v) => v !== null)
        : [desc(suppliers.createdAt)];

    return db.transaction(async (tx) => {
      const data = await tx
        .select({
          ...getTableColumns(suppliers),
        })
        .from(suppliers)
        .limit(input.perPage)
        .offset(offset)
        .where(where)
        .orderBy(...orderBy, asc(suppliers.id));

      const total = await tx
        .select({ count: count() })
        .from(suppliers)
        .where(where)
        .then((res) => res[0]?.count ?? 0);

      return {
        data,
        pageCount: Math.ceil(total / input.perPage),
      };
    });
  }

  static async create(data: CreateSupplierSchema, companyId: string) {
    const [created] = await db
      .insert(suppliers)
      .values({ ...data, companyId })
      .returning();

    return created;
  }

  static async update(
    id: string,
    data: UpdateSupplierSchema,
    companyId: string
  ) {
    const [updated] = await db
      .update(suppliers)
      .set(data)
      .where(and(eq(suppliers.id, id), eq(suppliers.companyId, companyId)))
      .returning();

    if (!updated) throw new ServiceError("Proveedor no encontrado");

    return updated;
  }

  static async delete(id: string, companyId: string) {
    const [deleted] = await db
      .delete(suppliers)
      .where(and(eq(suppliers.id, id), eq(suppliers.companyId, companyId)))
      .returning();

    if (!deleted) throw new ServiceError("Proveedor no encontrado");

    return deleted;
  }
}
