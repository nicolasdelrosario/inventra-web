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
  CreateProductSupplierSchema,
  GetProductSuppliersSchema,
  UpdateProductSupplierSchema,
} from "@/models/product-suppliers/schemas";
import { db } from "@/server/db";
import { products, productSuppliers, suppliers } from "@/server/db/schema";

export abstract class ProductSuppliersService {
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
      filters: input.filters,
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

          input.supplierSku
            ? ilike(productSuppliers.supplierSku, `%${input.supplierSku}%`)
            : undefined,

          input.leadTimeDays
            ? eq(productSuppliers.leadTimeDays, Number(input.leadTimeDays))
            : undefined,

          input.lastPriceCents
            ? eq(productSuppliers.lastPriceCents, Number(input.lastPriceCents))
            : undefined,

          input.createdAt.length > 0
            ? and(
                input.createdAt[0]
                  ? gte(
                      productSuppliers.createdAt,
                      (() => {
                        const date = new Date(input.createdAt[0]);
                        date.setHours(0, 0, 0, 0);
                        return date;
                      })()
                    )
                  : undefined,

                input.createdAt[1]
                  ? lte(
                      productSuppliers.createdAt,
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

    return db.transaction(async (tx) => {
      const data = await tx
        .select({
          ...getTableColumns(productSuppliers),
          supplierName: suppliers.name,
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
        );
      const [supplier] = await tx
        .select({ id: suppliers.id })
        .from(suppliers)
        .where(
          and(
            eq(suppliers.id, data.supplierId),
            eq(suppliers.companyId, companyId)
          )
        );
      if (!product || !supplier)
        throw new ServiceError("Producto o proveedor no encontrado");
      return tx
        .insert(productSuppliers)
        .values({ ...data, productId, companyId })
        .returning();
    });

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
        .select({ productId: productSuppliers.productId })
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
        .limit(1);
      const [supplier] = await tx
        .select({ id: suppliers.id })
        .from(suppliers)
        .where(
          and(
            eq(suppliers.id, data.supplierId),
            eq(suppliers.companyId, companyId)
          )
        )
        .limit(1);
      if (!association || !supplier)
        throw new ServiceError("Proveedor del producto no encontrado");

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
    });

    if (!updated)
      throw new ServiceError("Proveedor del producto no encontrado");

    return updated;
  }

  static async delete(productSupplierId: string, companyId: string) {
    const [deleted] = await db
      .delete(productSuppliers)
      .where(
        and(
          eq(productSuppliers.id, productSupplierId),
          eq(productSuppliers.companyId, companyId)
        )
      )
      .returning();

    if (!deleted)
      throw new ServiceError("Proveedor del producto no encontrado");

    return deleted;
  }
}
