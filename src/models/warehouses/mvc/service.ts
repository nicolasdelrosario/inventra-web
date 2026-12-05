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

import { ConflictError, ServiceError } from "@/core/errors";
import { filterColumns } from "@/lib/filter-columns";
import { filterDateColumn } from "@/lib/filter-date-column";
import { filterReferenceIds } from "@/lib/reference-filters";
import { enforceDemoQuota } from "@/models/demo/quotas";
import {
  CreateWarehouseSchema,
  GetWarehousesSchema,
  UpdateWarehouseSchema,
} from "@/models/warehouses/schemas";
import { db, readSnapshot } from "@/server/db";
import { memberships, purchaseOrders, users, warehouses } from "@/server/db/schema";
import { isForeignKeyViolation } from "@/server/db/utils";

export abstract class WarehousesService {
  private static async validateResponsibleUser(
    tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
    userId: string | null | undefined,
    companyId: string
  ) {
    if (!userId) return;
    const [membership] = await tx
      .select({ userId: memberships.userId })
      .from(memberships)
      .innerJoin(users, eq(users.id, memberships.userId))
      .where(
        and(
          eq(memberships.userId, userId),
          eq(memberships.companyId, companyId),
          eq(memberships.isActive, true),
          eq(users.isActive, true)
        )
      )
      .limit(1);
    if (!membership) throw new ServiceError("El responsable no está disponible en esta empresa.");
  }

  static async get(companyId: string) {
    return db
      .select()
      .from(warehouses)
      .where(eq(warehouses.companyId, companyId));
  }

  static async getFilterOptions(companyId: string) {
    return db
      .select({ id: warehouses.id, name: warehouses.name })
      .from(warehouses)
      .where(eq(warehouses.companyId, companyId))
      .orderBy(asc(warehouses.name), asc(warehouses.id));
  }

  static async getAll(input: GetWarehousesSchema, companyId: string) {
    const offset = (input.page - 1) * input.perPage;

    const advancedTable =
      input.filterFlag === "advancedFilters" ||
      input.filterFlag === "commandFilters";

    const advancedWhere = filterColumns({
      table: warehouses,
      filters: advancedTable ? input.filters : [],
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
          filterReferenceIds(warehouses.responsibleUserId, input.responsibleUserId),
          filterDateColumn(warehouses.createdAt, "isBetween", input.createdAt)
        );

    const responsibleName = sql`trim(${users.name} || ' ' || ${users.paternalLastName})`;
    const sortColumns = {
      ...getTableColumns(warehouses),
      responsibleUserId: responsibleName,
      responsibleUserName: responsibleName,
    };

    const orderBy =
      input.sort.length > 0
        ? input.sort
            .map((item) => {
              if (!Object.hasOwn(sortColumns, item.id)) return null;
              const column = sortColumns[item.id as keyof typeof sortColumns];
              return item.desc ? desc(column) : asc(column);
            })
            .filter((v) => v !== null)
        : [desc(warehouses.createdAt)];

    return readSnapshot(async (tx) => {
      const data = await tx
        .select({
          ...getTableColumns(warehouses),
          responsibleUserName: users.name,
          responsibleUserLastName: users.paternalLastName,
          responsibleUserEmail: users.email,
          responsibleUserAvatar: users.avatar,
        })
        .from(warehouses)
        .leftJoin(
          memberships,
          and(
            eq(warehouses.responsibleUserId, memberships.userId),
            eq(memberships.companyId, companyId),
            eq(memberships.isActive, true)
          )
        )
        .leftJoin(users, and(eq(memberships.userId, users.id), eq(users.isActive, true)))
        .limit(input.perPage)
        .offset(offset)
        .where(where)
        .orderBy(...orderBy, asc(warehouses.id));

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
    const [created] = await db.transaction(async (tx) => {
      await enforceDemoQuota(tx, companyId, "warehouses");
      await this.validateResponsibleUser(tx, data.responsibleUserId, companyId);
      return tx
        .insert(warehouses)
        .values({ ...data, companyId })
        .returning();
    });

    return created;
  }

  static async update(
    id: string,
    data: UpdateWarehouseSchema,
    companyId: string
  ) {
    const scope = and(eq(warehouses.id, id), eq(warehouses.companyId, companyId));
    const [updated] = await db.transaction(async (tx) => {
      if (data.responsibleUserId) {
        const [current] = await tx
          .select({ responsibleUserId: warehouses.responsibleUserId })
          .from(warehouses)
          .where(scope)
          .for("update");
        if (!current) throw new ServiceError("Almacén no encontrado");
        if (current.responsibleUserId !== data.responsibleUserId.toLowerCase())
          await this.validateResponsibleUser(tx, data.responsibleUserId, companyId);
      }
      return tx
        .update(warehouses)
        .set(data)
        .where(scope)
        .returning();
    });

    if (!updated) throw new ServiceError("Almacén no encontrado");

    return updated;
  }

  static async delete(id: string, companyId: string) {
    const [warehouse] = await this.deleteMany([id], companyId);
    return warehouse!;
  }

  static async deleteMany(ids: string[], companyId: string) {
    const selectedIds = [...new Set(ids.map((id) => id.toLowerCase()))];
    const scope = and(inArray(warehouses.id, selectedIds), eq(warehouses.companyId, companyId));
    const notFound = selectedIds.length === 1
      ? "Almacén no encontrado"
      : "Uno o más almacenes de la selección no están disponibles.";

    return db.transaction(async (tx) => {
      const selected = await tx.select({ id: warehouses.id }).from(warehouses)
        .where(scope).orderBy(asc(warehouses.id)).for("update");
      if (selected.length !== selectedIds.length) throw new ServiceError(notFound);

      const inUse = "Se conservó la selección porque algún almacén tiene registros de stock, lotes, órdenes de compra o historial. Puedes desactivarlo desde Editar.";
      // La clave foránea de las órdenes permite poner el almacén en null al borrarlo.
      const [order] = await tx.select({ id: purchaseOrders.id }).from(purchaseOrders)
        .where(inArray(purchaseOrders.warehouseId, selectedIds)).limit(1);
      if (order) throw new ConflictError(inUse);

      const deleted = await tx.delete(warehouses).where(scope).returning().catch((error: unknown) => {
        if (isForeignKeyViolation(error)) throw new ConflictError(inUse);
        throw error;
      });
      if (deleted.length !== selectedIds.length) throw new ServiceError(notFound);
      return deleted;
    });
  }
}
