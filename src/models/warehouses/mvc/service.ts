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
  CreateWarehouseSchema,
  GetWarehousesSchema,
  UpdateWarehouseSchema,
} from "@/models/warehouses/schemas";
import { db } from "@/server/db";
import { users, warehouses } from "@/server/db/schema";

export abstract class WarehousesService {
  static async get(companyId: string) {
    return db
      .select()
      .from(warehouses)
      .where(eq(warehouses.companyId, companyId));
  }

  static async getAll(input: GetWarehousesSchema, companyId: string) {
    const offset = (input.page - 1) * input.perPage;

    const advancedTable =
      input.filterFlag === "advancedFilters" ||
      input.filterFlag === "commandFilters";

    const advancedWhere = filterColumns({
      table: warehouses,
      filters: input.filters,
      joinOperator: input.joinOperator,
    });

    const where = advancedTable
      ? and(eq(warehouses.companyId, companyId), advancedWhere)
      : and(
          eq(warehouses.companyId, companyId),
          input.name ? ilike(warehouses.name, `%${input.name}%`) : undefined,
          input.department
            ? ilike(warehouses.department, `%${input.department}%`)
            : undefined,
          input.province
            ? ilike(warehouses.province, `%${input.province}%`)
            : undefined,
          input.district
            ? ilike(warehouses.district, `%${input.district}%`)
            : undefined,
          input.isActive
            ? eq(warehouses.isActive, input.isActive === "true")
            : undefined,
          input.responsibleUserId.length > 0
            ? inArray(warehouses.responsibleUserId, input.responsibleUserId)
            : undefined,
          input.createdAt.length > 0
            ? and(
                input.createdAt[0]
                  ? gte(
                      warehouses.createdAt,
                      (() => {
                        const date = new Date(input.createdAt[0]);
                        date.setHours(0, 0, 0, 0);
                        return date;
                      })()
                    )
                  : undefined,
                input.createdAt[1]
                  ? lte(
                      warehouses.createdAt,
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

    const columns = getTableColumns(warehouses);

    const orderBy =
      input.sort.length > 0
        ? input.sort
            .map((item) => {
              const column =
                (item.id as string) === "responsibleUserName"
                  ? users.name
                  : columns[item.id as keyof typeof columns];

              if (!column) return null;

              return item.desc ? desc(column) : asc(column);
            })
            .filter((v) => v !== null)
        : [desc(warehouses.createdAt)];

    return db.transaction(async (tx) => {
      const data = await tx
        .select({
          ...getTableColumns(warehouses),
          responsibleUserName: users.name,
          responsibleUserLastName: users.paternalLastName,
          responsibleUserEmail: users.email,
          responsibleUserAvatar: users.avatar,
        })
        .from(warehouses)
        .leftJoin(users, eq(warehouses.responsibleUserId, users.id))
        .limit(input.perPage)
        .offset(offset)
        .where(where)
        .orderBy(...orderBy);

      const total = await tx
        .select({ count: count() })
        .from(warehouses)
        .where(where)
        .then((res) => res[0]?.count ?? 0);

      return {
        data,
        pageCount: Math.ceil(total / input.perPage),
      };
    });
  }

  static async create(data: CreateWarehouseSchema, companyId: string) {
    const [created] = await db
      .insert(warehouses)
      .values({ ...data, companyId })
      .returning();

    return created;
  }

  static async update(
    id: string,
    data: UpdateWarehouseSchema,
    companyId: string
  ) {
    const [updated] = await db
      .update(warehouses)
      .set(data)
      .where(and(eq(warehouses.id, id), eq(warehouses.companyId, companyId)))
      .returning();

    if (!updated) throw new ServiceError("Almacén no encontrado");

    return updated;
  }

  static async delete(id: string, companyId: string) {
    const [deleted] = await db
      .delete(warehouses)
      .where(and(eq(warehouses.id, id), eq(warehouses.companyId, companyId)))
      .returning();

    if (!deleted) throw new ServiceError("Almacén no encontrado");

    return deleted;
  }
}
