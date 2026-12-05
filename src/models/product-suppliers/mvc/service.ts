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
  notExists,
} from "drizzle-orm";

import { ConflictError, ServiceError } from "@/core/errors";
import { filterColumns } from "@/lib/filter-columns";
import { filterDateColumn } from "@/lib/filter-date-column";
import {
  CreateProductSupplierSchema,
  GetProductSuppliersSchema,
  UpdateProductSupplierSchema,
} from "@/models/product-suppliers/schemas";
import { db, readSnapshot } from "@/server/db";
import { products, productSuppliers, suppliers } from "@/server/db/schema";
import { getUniqueViolationConstraint } from "@/server/db/utils";

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

async function requireSupplier(
  tx: Transaction,
  companyId: string,
  supplierId: string,
  notFound: string,
  currentSupplierId?: string
) {
  const [supplier] = await tx.select({ isActive: suppliers.isActive })
    .from(suppliers)
    .where(and(eq(suppliers.id, supplierId), eq(suppliers.companyId, companyId)))
    .for("share");
  if (!supplier) throw new ServiceError(notFound);
  if (!supplier.isActive && supplierId.toLowerCase() !== currentSupplierId) {
    throw new ConflictError("El proveedor ya no está activo. Elige un proveedor activo.");
  }
}

function handleLinkWriteError(error: unknown): never {
  if (getUniqueViolationConstraint(error) === "product_suppliers_unique_idx") {
    throw new ConflictError("Este proveedor ya está vinculado al producto.");
  }
  throw error;
}

export abstract class ProductSuppliersService {
  static getAvailableSuppliers(productId: string, companyId: string) {
    const product = db.select({ id: products.id }).from(products).where(and(
      eq(products.id, productId),
      eq(products.companyId, companyId)
    ));
    const linked = db.select({ id: productSuppliers.id }).from(productSuppliers).where(and(
      eq(productSuppliers.productId, productId),
      eq(productSuppliers.supplierId, suppliers.id),
      eq(productSuppliers.companyId, companyId)
    ));

    return db.select({ id: suppliers.id, name: suppliers.name }).from(suppliers).where(and(
      eq(suppliers.companyId, companyId),
      eq(suppliers.isActive, true),
      exists(product),
      notExists(linked)
    )).orderBy(asc(suppliers.name), asc(suppliers.id));
  }

  static async getByProduct(
    productId: string,
    input: GetProductSuppliersSchema,
    companyId: string
  ) {
    const offset = (input.page - 1) * input.perPage;

    const advancedTable =
      input.filterFlag === "advancedFilters" ||
      input.filterFlag === "commandFilters";

    const advancedWhere = filterColumns({
      table: productSuppliers,
      filters: advancedTable ? input.filters : [],
      joinOperator: input.joinOperator,
      relatedColumns: { supplierName: suppliers.name },
    });

    const where = advancedTable
      ? and(
          eq(productSuppliers.companyId, companyId),
          eq(productSuppliers.productId, productId),
          advancedWhere
        )
      : and(
          eq(productSuppliers.companyId, companyId),
          eq(productSuppliers.productId, productId),

          input.supplierId
            ? eq(productSuppliers.supplierId, input.supplierId)
            : undefined,

          input.supplierName
            ? ilike(suppliers.name, `%${input.supplierName}%`)
            : undefined,

          input.supplierSku
            ? ilike(productSuppliers.supplierSku, `%${input.supplierSku}%`)
            : undefined,

          input.leadTimeDays
            ? eq(productSuppliers.leadTimeDays, Number(input.leadTimeDays))
            : undefined,

          input.lastPriceCents
            ? eq(productSuppliers.lastPriceCents, Number(input.lastPriceCents))
            : undefined,

          filterDateColumn(productSuppliers.createdAt, "isBetween", input.createdAt)
        );

    const columns = getTableColumns(productSuppliers);

    const orderBy =
      input.sort.length > 0
        ? input.sort
            .map((item) => {
              const column =
                (item.id as string) === "supplierName"
                  ? suppliers.name
                  : columns[item.id as keyof typeof columns];

              if (!column) return null;

              return item.desc ? desc(column) : asc(column);
            })
            .filter((v) => v !== null)
        : [desc(productSuppliers.createdAt)];

    return readSnapshot(async (tx) => {
      const data = await tx
        .select({
          ...getTableColumns(productSuppliers),
          supplierName: suppliers.name,
          supplierActive: suppliers.isActive,
        })
        .from(productSuppliers)
        .leftJoin(
          suppliers,
          and(
            eq(productSuppliers.supplierId, suppliers.id),
            eq(suppliers.companyId, companyId)
          )
        )
        .where(where)
        .orderBy(...orderBy, asc(productSuppliers.id))
        .limit(input.perPage)
        .offset(offset);

      const total = await tx
        .select({ count: count() })
        .from(productSuppliers)
        .leftJoin(
          suppliers,
          and(
            eq(productSuppliers.supplierId, suppliers.id),
            eq(suppliers.companyId, companyId)
          )
        )
        .where(where)
        .then((res) => res[0]?.count ?? 0);

      return {
        data,
        pageCount: Math.ceil(total / input.perPage),
      };
    });
  }

  static async create(
    productId: string,
    data: CreateProductSupplierSchema,
    companyId: string
  ) {
    const [created] = await db.transaction(async (tx) => {
      const [product] = await tx
        .select({ id: products.id })
        .from(products)
        .where(
          and(eq(products.id, productId), eq(products.companyId, companyId))
        )
        .for("key share");
      const notFound = "Producto o proveedor no encontrado";
      if (!product) throw new ServiceError(notFound);
      await requireSupplier(tx, companyId, data.supplierId, notFound);
      return tx
        .insert(productSuppliers)
        .values({ ...data, productId, companyId })
        .returning();
    }).catch(handleLinkWriteError);

    if (!created) throw new ServiceError("Error al agregar proveedor");

    return created;
  }

  static async update(
    productSupplierId: string,
    data: UpdateProductSupplierSchema,
    companyId: string
  ) {
    const [updated] = await db.transaction(async (tx) => {
      const [association] = await tx
        .select({ supplierId: productSuppliers.supplierId })
        .from(productSuppliers)
        .innerJoin(
          products,
          and(
            eq(productSuppliers.productId, products.id),
            eq(products.companyId, companyId)
          )
        )
        .where(
          and(
            eq(productSuppliers.id, productSupplierId),
            eq(productSuppliers.companyId, companyId)
          )
        )
        .for("update", { of: productSuppliers });
      const notFound = "Proveedor del producto no encontrado";
      if (!association) throw new ServiceError(notFound);
      await requireSupplier(
        tx, companyId, data.supplierId ?? association.supplierId, notFound, association.supplierId
      );

      return tx
        .update(productSuppliers)
        .set(data)
        .where(
          and(
            eq(productSuppliers.id, productSupplierId),
            eq(productSuppliers.companyId, companyId)
          )
        )
        .returning();
    }).catch(handleLinkWriteError);

    if (!updated)
      throw new ServiceError("Proveedor del producto no encontrado");

    return updated;
  }

  static async delete(productSupplierId: string, companyId: string) {
    const [deleted] = await this.deleteMany([productSupplierId], companyId);
    return deleted!;
  }

  static async deleteMany(ids: string[], companyId: string) {
    const selectedIds = [...new Set(ids.map((id) => id.toLowerCase()))];
    const scope = and(
      eq(productSuppliers.companyId, companyId),
      inArray(productSuppliers.id, selectedIds)
    );
    const notFound = selectedIds.length === 1
      ? "Proveedor del producto no encontrado"
      : "Uno o más vínculos de la selección no están disponibles.";

    return db.transaction(async (tx) => {
      const selected = await tx
        .select({ id: productSuppliers.id })
        .from(productSuppliers)
        .innerJoin(
          products,
          and(eq(productSuppliers.productId, products.id), eq(products.companyId, companyId))
        )
        .where(scope)
        .orderBy(asc(productSuppliers.id))
        .for("update", { of: productSuppliers });
      if (selected.length !== selectedIds.length) throw new ServiceError(notFound);

      const deleted = await tx.delete(productSuppliers).where(scope).returning();
      if (deleted.length !== selectedIds.length) throw new ServiceError(notFound);
      return deleted;
    });
  }
}
