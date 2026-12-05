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
  CreateSupplierSchema,
  GetSuppliersSchema,
  UpdateSupplierSchema,
} from "@/models/suppliers/schemas";
import { db, readSnapshot } from "@/server/db";
import { productSuppliers, purchaseOrders, suppliers } from "@/server/db/schema";
import { isForeignKeyViolation } from "@/server/db/utils";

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

  static async getById(id: string, companyId: string) {
    const [supplier] = await db
      .select()
      .from(suppliers)
      .where(and(eq(suppliers.id, id), eq(suppliers.companyId, companyId)))
      .limit(1);
    return supplier;
  }

  static async getAll(input: GetSuppliersSchema, companyId: string) {
    const offset = (input.page - 1) * input.perPage;

    const advancedTable =
      input.filterFlag === "advancedFilters" ||
      input.filterFlag === "commandFilters";

    const advancedWhere = filterColumns({
      table: suppliers,
      filters: advancedTable ? input.filters : [],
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

          filterDateColumn(suppliers.createdAt, "isBetween", input.createdAt)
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

    return readSnapshot(async (tx) => {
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
    const [supplier] = await this.deleteMany([id], companyId);
    return supplier!;
  }

  static async deleteMany(ids: string[], companyId: string) {
    const selectedIds = [...new Set(ids.map((id) => id.toLowerCase()))];
    const scope = and(
      inArray(suppliers.id, selectedIds),
      eq(suppliers.companyId, companyId)
    );
    const notFound = selectedIds.length === 1
      ? "Proveedor no encontrado"
      : "Uno o más proveedores de la selección no están disponibles.";
    const conflict =
      "Se conservó la selección porque algún proveedor está vinculado a productos u órdenes de compra. Puedes desactivarlo desde Editar.";

    return db.transaction(async (tx) => {
      const selected = await tx
        .select({ id: suppliers.id })
        .from(suppliers)
        .where(scope)
        .orderBy(asc(suppliers.id))
        .for("update");
      if (selected.length !== selectedIds.length) throw new ServiceError(notFound);

      const [association] = await tx
        .select({ id: productSuppliers.id })
        .from(productSuppliers)
        .where(inArray(productSuppliers.supplierId, selectedIds))
        .limit(1);
      const [order] = await tx
        .select({ id: purchaseOrders.id })
        .from(purchaseOrders)
        .where(inArray(purchaseOrders.supplierId, selectedIds))
        .limit(1);
      if (association || order) throw new ConflictError(conflict);

      const deleted = await tx
        .delete(suppliers)
        .where(scope)
        .returning()
        .catch((error: unknown) => {
          if (isForeignKeyViolation(error)) throw new ConflictError(conflict);
          throw error;
        });
      if (deleted.length !== selectedIds.length) throw new ServiceError(notFound);
      return deleted;
    });
  }
}
