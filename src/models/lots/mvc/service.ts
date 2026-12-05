import {
  and,
  asc,
  count,
  desc,
  eq,
  exists,
  getTableColumns,
  gte,
  ilike,
  inArray,
  lte,
  sql,
} from "drizzle-orm";

import { ConflictError, ServiceError } from "@/core/errors";
import { filterColumns, parseNumericFilter } from "@/lib/filter-columns";
import { filterDateColumn } from "@/lib/filter-date-column";
import { filterReferenceIds } from "@/lib/reference-filters";
import { idParamsSchema } from "@/lib/schemas";
import { formatLotDate, lotDateOrderError } from "@/models/lots/calendar";
import {
  CreateLotSchema,
  GetLotsSchema,
  UpdateLotSchema,
} from "@/models/lots/schemas";
import { db } from "@/server/db";
import {
  kardex,
  lots,
  movementItems,
  products,
  productVariants,
  stock,
  warehouses,
} from "@/server/db/schema";
import { getUniqueViolationConstraint, isForeignKeyViolation } from "@/server/db/utils";

function rethrowLotWriteError(error: unknown): never {
  if (getUniqueViolationConstraint(error) === "lots_unique") {
    throw new ConflictError("Ya existe un lote con ese número para esta variante y almacén.");
  }
  throw error;
}

export abstract class LotsService {
  static async get(companyId: string) {
    return db.select().from(lots).where(eq(lots.companyId, companyId));
  }

  static async getAll(input: GetLotsSchema, companyId: string) {
    const selectedLot = input.lotId === null
      ? undefined
      : idParamsSchema.safeParse({ id: input.lotId });
    const selectedStock = input.stockId === null
      ? undefined
      : idParamsSchema.safeParse({ id: input.stockId });
    if ((selectedLot && !selectedLot.success) || (selectedStock && !selectedStock.success)) {
      return { data: [], pageCount: 0 };
    }

    const offset = (input.page - 1) * input.perPage;
    const scope = and(
      eq(lots.companyId, companyId),
      selectedLot ? eq(lots.id, selectedLot.data.id) : undefined,
      selectedStock ? exists(
        db.select({ id: stock.id })
          .from(stock)
          .where(and(
            eq(stock.id, selectedStock.data.id),
            eq(stock.companyId, companyId),
            eq(stock.productId, lots.productId),
            eq(stock.variantId, lots.variantId),
            eq(stock.warehouseId, lots.warehouseId)
          ))
      ) : undefined
    );

    const advancedTable =
      input.filterFlag === "advancedFilters" ||
      input.filterFlag === "commandFilters";

    const advancedWhere = filterColumns({
      table: lots,
      filters: input.filters,
      joinOperator: input.joinOperator,
      resolveFilter: (filter) => {
        if (filter.id === "manufactureDate" || filter.id === "expirationDate") {
          return filterDateColumn(lots[filter.id], filter.operator, filter.value, "calendarDate") ?? null;
        }
      },
      relatedColumns: {
        productName: products.name,
        variantName: productVariants.name,
        warehouseName: warehouses.name,
      },
    });

    const where = advancedTable
      ? and(scope, advancedWhere)
      : and(
          scope,

          input.lotNumber
            ? ilike(lots.lotNumber, `%${input.lotNumber}%`)
            : undefined,

          filterDateColumn(lots.manufactureDate, "isBetween", input.manufactureDate, "calendarDate"),
          filterDateColumn(lots.expirationDate, "isBetween", input.expirationDate, "calendarDate"),
          filterDateColumn(lots.createdAt, "isBetween", input.createdAt),

          input.initialQuantity.length > 0
            ? and(
                input.initialQuantity[0]
                  ? gte(
                      lots.initialQuantity,
                      parseNumericFilter(input.initialQuantity[0], false)
                    )
                  : undefined,
                input.initialQuantity[1]
                  ? lte(
                      lots.initialQuantity,
                      parseNumericFilter(input.initialQuantity[1], false)
                    )
                  : undefined
              )
            : undefined,

          input.currentQuantity.length > 0
            ? and(
                input.currentQuantity[0]
                  ? gte(
                      lots.currentQuantity,
                      parseNumericFilter(input.currentQuantity[0], false)
                    )
                  : undefined,
                input.currentQuantity[1]
                  ? lte(
                      lots.currentQuantity,
                      parseNumericFilter(input.currentQuantity[1], false)
                    )
                  : undefined
              )
            : undefined,

          filterReferenceIds(lots.productId, input.productId),
          filterReferenceIds(lots.variantId, input.variantId),
          filterReferenceIds(lots.warehouseId, input.warehouseId)
        );

    const variantLabel = sql<string>`${productVariants.name} || ' (' || ${productVariants.sku} || ')'`;
    const columns = {
      ...getTableColumns(lots),
      productId: products.name,
      productName: products.name,
      warehouseId: warehouses.name,
      warehouseName: warehouses.name,
      variantLabel,
    };

    const orderBy =
      input.sort.length > 0
        ? input.sort
            .map((item) => {
              const column = columns[item.id as keyof typeof columns];

              if (!column) return null;

              return item.desc ? desc(column) : asc(column);
            })
            .filter((v) => v !== null)
        : [desc(lots.createdAt)];

    const data = await db
      .select({
        ...getTableColumns(lots),
        productName: products.name,
        variantName: productVariants.name,
        variantSku: productVariants.sku,
        variantLabel,
        warehouseName: warehouses.name,
      })
      .from(lots)
      .innerJoin(
        products,
        and(eq(lots.productId, products.id), eq(products.companyId, companyId))
      )
      .innerJoin(
        productVariants,
        and(
          eq(lots.variantId, productVariants.id),
          eq(productVariants.companyId, companyId),
          eq(productVariants.productId, lots.productId)
        )
      )
      .innerJoin(
        warehouses,
        and(
          eq(lots.warehouseId, warehouses.id),
          eq(warehouses.companyId, companyId)
        )
      )
      .limit(input.perPage)
      .offset(offset)
      .where(where)
      .orderBy(...orderBy, asc(lots.id));

    const total = await db
      .select({ count: count() })
      .from(lots)
      .innerJoin(
        products,
        and(eq(lots.productId, products.id), eq(products.companyId, companyId))
      )
      .innerJoin(
        productVariants,
        and(
          eq(lots.variantId, productVariants.id),
          eq(productVariants.companyId, companyId),
          eq(productVariants.productId, lots.productId)
        )
      )
      .innerJoin(
        warehouses,
        and(
          eq(lots.warehouseId, warehouses.id),
          eq(warehouses.companyId, companyId)
        )
      )
      .where(where)
      .then((res) => res[0]?.count ?? 0);

    return {
      data,
      pageCount: Math.ceil(total / input.perPage),
    };
  }

  static async getById(id: string, companyId: string) {
    const [lot] = await db
      .select({
        ...getTableColumns(lots),
        productName: products.name,
        variantName: productVariants.name,
        warehouseName: warehouses.name,
      })
      .from(lots)
      .innerJoin(
        products,
        and(eq(lots.productId, products.id), eq(products.companyId, companyId))
      )
      .innerJoin(
        productVariants,
        and(
          eq(lots.variantId, productVariants.id),
          eq(productVariants.companyId, companyId),
          eq(productVariants.productId, lots.productId)
        )
      )
      .innerJoin(
        warehouses,
        and(
          eq(lots.warehouseId, warehouses.id),
          eq(warehouses.companyId, companyId)
        )
      )
      .where(and(eq(lots.id, id), eq(lots.companyId, companyId)));

    if (!lot) throw new ServiceError("Lote no encontrado");

    return lot;
  }

  static async create(data: CreateLotSchema, companyId: string) {
    const dateError = lotDateOrderError(data);
    if (dateError) throw new ServiceError(dateError);

    const [lot] = await db.transaction(async (tx) => {
      // Bloquear el producto antes de insertar evita un interbloqueo con una transferencia.
      const [product] = await tx
        .select({ id: products.id })
        .from(products)
        .where(
          and(
            eq(products.id, data.productId),
            eq(products.companyId, companyId)
          )
        )
        .limit(1)
        .for("key share");
      const [variant] = await tx
        .select({ id: productVariants.id })
        .from(productVariants)
        .where(
          and(
            eq(productVariants.id, data.variantId),
            eq(productVariants.productId, data.productId),
            eq(productVariants.companyId, companyId)
          )
        )
        .limit(1);
      const [warehouse] = await tx
        .select({ id: warehouses.id })
        .from(warehouses)
        .where(
          and(
            eq(warehouses.id, data.warehouseId),
            eq(warehouses.companyId, companyId)
          )
        )
        .limit(1);
      if (!product || !variant || !warehouse)
        throw new ServiceError("Referencia no encontrada");

      return tx
        .insert(lots)
        .values({
          ...data,
          companyId,
          initialQuantity: 0,
          currentQuantity: 0,
        })
        .returning()
        .catch(rethrowLotWriteError);
    });

    if (!lot) throw new ServiceError("Error al crear lote");

    return lot;
  }

  static async update(id: string, data: UpdateLotSchema, companyId: string) {
    const scope = and(eq(lots.id, id), eq(lots.companyId, companyId));
    return db.transaction(async (tx) => {
      const [current] = await tx
        .select({ manufactureDate: lots.manufactureDate, expirationDate: lots.expirationDate })
        .from(lots)
        .where(scope)
        .for("update");
      if (!current) throw new ServiceError("Lote no encontrado o error al actualizar");

      if (data.manufactureDate !== undefined || data.expirationDate !== undefined) {
        const manufactureDate = data.manufactureDate === undefined ? current.manufactureDate : data.manufactureDate;
        const expirationDate = data.expirationDate === undefined ? current.expirationDate : data.expirationDate;
        const dateError = lotDateOrderError({ manufactureDate, expirationDate });
        if (dateError) {
          let reference = "";
          if (data.manufactureDate === undefined) {
            reference = ` La fabricación registrada es del ${formatLotDate(manufactureDate)}.`;
          } else if (data.expirationDate === undefined) {
            reference = ` El vencimiento registrado es el ${formatLotDate(expirationDate)}.`;
          }
          throw new ServiceError(dateError + reference);
        }
      }

      const [lot] = await tx.update(lots).set(data).where(scope).returning().catch(rethrowLotWriteError);
      if (!lot) throw new ServiceError("Lote no encontrado o error al actualizar");
      return lot;
    });
  }

  static async delete(id: string, companyId: string) {
    const [lot] = await this.deleteMany([id], companyId);
    return lot!;
  }

  static async deleteMany(ids: string[], companyId: string) {
    const selectedIds = [...new Set(ids.map((id) => id.toLowerCase()))];
    const scope = and(inArray(lots.id, selectedIds), eq(lots.companyId, companyId));
    const notFound = selectedIds.length === 1
      ? "Lote no encontrado"
      : "Uno o más lotes de la selección no están disponibles.";
    const conflict = "Se conservó la selección porque algún lote tiene saldo o historial. Retira ese lote de la selección para continuar.";

    return db.transaction(async (tx) => {
      const selected = await tx
        .select()
        .from(lots)
        .where(scope)
        .orderBy(asc(lots.createdAt), asc(lots.id))
        .for("update");
      if (selected.length !== selectedIds.length) throw new ServiceError(notFound);
      if (selected.some((lot) => lot.currentQuantity !== 0)) throw new ConflictError(conflict);

      const [movementReference] = await tx
        .select({ id: movementItems.id })
        .from(movementItems)
        .where(inArray(movementItems.lotId, selectedIds))
        .limit(1);
      const [kardexReference] = await tx
        .select({ id: kardex.id })
        .from(kardex)
        .where(inArray(kardex.lotId, selectedIds))
        .limit(1);
      if (movementReference || kardexReference) throw new ConflictError(conflict);

      const deleted = await tx.delete(lots).where(scope).returning().catch((error: unknown) => {
        if (isForeignKeyViolation(error)) throw new ConflictError(conflict);
        throw error;
      });
      if (deleted.length !== selectedIds.length) throw new ServiceError(notFound);
      return deleted;
    });
  }
}
