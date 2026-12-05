import { createHash } from "node:crypto";

import {
  and,
  asc,
  count,
  desc,
  eq,
  getTableColumns,
  gt,
  inArray,
  sql,
} from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";

import { DEFAULT_LOCALE, MAX_INVENTORY_QUANTITY, MovementType } from "@/core/constants";
import { ConflictError, ServiceError } from "@/core/errors";
import { filterColumns } from "@/lib/filter-columns";
import { filterDateColumn } from "@/lib/filter-date-column";
import { solesToCents } from "@/lib/money";
import { filterReferenceIds } from "@/lib/reference-filters";
import { writeAuditEvent } from "@/models/audit/mvc/service";
import { enforceDemoQuota } from "@/models/demo/quotas";
import { KardexService } from "@/models/kardex/mvc/service";
import { eligibleLotBalance, lotExpirationFields } from "@/models/lots/availability";
import { lotCalendarDay } from "@/models/lots/calendar";
import { MovementItemsService } from "@/models/movement-items/mvc/service";
import {
  inactiveMovementCatalogCode,
  MovementCatalogConflictError,
  requiresActiveMovementCatalog,
  unavailableMovementCatalogCode,
} from "@/models/movements/catalog-conflict";
import { allocateLots } from "@/models/movements/lot-allocation";
import {
  type CreateMovementRequest,
  type CreateMovementSchema,
  createMovementSchema,
  type GetMovementsSchema,
  type MovementLotOptions,
} from "@/models/movements/schemas";
import { InactiveWarehouseDestinationError } from "@/models/warehouses/destination-conflict";
import { MovementWarehouseUnavailableError } from "@/models/warehouses/movement-conflict";
import { db, readSnapshot } from "@/server/db";
import {
  lots,
  memberships,
  movementItems,
  movementRequests,
  movements,
  products,
  productVariants,
  stock,
  users,
  warehouses,
} from "@/server/db/schema";
import { getUniqueViolationConstraint } from "@/server/db/utils";

type DbTransaction = Parameters<Parameters<typeof db.transaction>[0]>[0];
const warehouseOrigin = alias(warehouses, "warehouse_origin");
const warehouseDestination = alias(warehouses, "warehouse_destination");
const responsibleMembership = alias(memberships, "responsible_membership");

function normalizeMovementReferences(data: CreateMovementSchema): CreateMovementSchema {
  return {
    ...data,
    warehouseOriginId: data.warehouseOriginId?.toLowerCase() ?? data.warehouseOriginId,
    warehouseDestinationId: data.warehouseDestinationId?.toLowerCase() ?? data.warehouseDestinationId,
    responsibleUserId: data.responsibleUserId?.toLowerCase() ?? data.responsibleUserId,
    items: data.items.map((item) => ({
      ...item,
      productId: item.productId.toLowerCase(),
      variantId: item.variantId.toLowerCase(),
      lotId: item.lotId?.toLowerCase() ?? item.lotId,
    })),
  };
}

function hashMovementPayload(data: CreateMovementSchema) {
  return createHash("sha256").update(JSON.stringify(data)).digest("hex");
}

export class MovementLotUnavailableError extends ServiceError {
  constructor() {
    super("Lote no encontrado");
  }
}

export class MovementLotConfigurationError extends ServiceError {}

export class MovementReferenceInUseError extends ConflictError {}

export abstract class MovementsService {
  static async getLotOptions(location: MovementLotOptions, companyId: string) {
    return db.select({
      id: lots.id,
      lotNumber: lots.lotNumber,
      currentQuantity: lots.currentQuantity,
      ...lotExpirationFields(),
    })
      .from(lots)
      .where(and(
        eq(lots.companyId, companyId),
        eq(lots.warehouseId, location.warehouseId),
        eq(lots.productId, location.productId),
        eq(lots.variantId, location.variantId),
        location.type === MovementType.ENTRY ? undefined : gt(lots.currentQuantity, 0)
      ))
      .orderBy(asc(lots.lotNumber), asc(lots.id));
  }

  static async get(companyId: string) {
    return db
      .select()
      .from(movements)
      .where(eq(movements.companyId, companyId));
  }

  static async getAll(input: GetMovementsSchema, companyId: string) {
    const offset = (input.page - 1) * input.perPage;

    const advancedTable =
      input.filterFlag === "advancedFilters" ||
      input.filterFlag === "commandFilters";

    const advancedWhere = filterColumns({
      table: movements,
      filters: advancedTable ? input.filters : [],
      joinOperator: input.joinOperator,
      relatedColumns: {
        warehouseOriginName: warehouseOrigin.name,
        warehouseDestinationName: warehouseDestination.name,
        responsibleUserName: users.name,
        responsibleUserLastName: users.paternalLastName,
        responsibleUserEmail: users.email,
      },
    });

    const where = advancedTable
      ? and(eq(movements.companyId, companyId), advancedWhere)
      : and(
          eq(movements.companyId, companyId),

          input.type.length > 0
            ? inArray(movements.type, input.type)
            : undefined,

          input.reason.length > 0
            ? inArray(movements.reason, input.reason)
            : undefined,

          input.referenceNumber
            ? eq(movements.referenceNumber, input.referenceNumber)
            : undefined,

          filterReferenceIds(movements.warehouseOriginId, input.warehouseOriginId),
          filterReferenceIds(movements.warehouseDestinationId, input.warehouseDestinationId),
          filterReferenceIds(movements.responsibleUserId, input.responsibleUserId),

          filterDateColumn(movements.createdAt, "isBetween", input.createdAt)
        );

    const responsibleName = sql`trim(${users.name} || ' ' || ${users.paternalLastName})`;
    const sortColumns = {
      ...getTableColumns(movements),
      warehouseOriginId: warehouseOrigin.name,
      warehouseOriginName: warehouseOrigin.name,
      warehouseDestinationId: warehouseDestination.name,
      warehouseDestinationName: warehouseDestination.name,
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
        : [desc(movements.createdAt)];

    return readSnapshot(async (tx) => {
      const data = await tx
        .select({
          ...getTableColumns(movements),

          warehouseOriginName: warehouseOrigin.name,
          warehouseDestinationName: warehouseDestination.name,

          responsibleUserName: users.name,
          responsibleUserLastName: users.paternalLastName,
          responsibleUserEmail: users.email,
          responsibleUserAvatar: users.avatar,
        })
        .from(movements)
        .leftJoin(
          warehouseOrigin,
          and(
            eq(movements.warehouseOriginId, warehouseOrigin.id),
            eq(warehouseOrigin.companyId, companyId)
          )
        )
        .leftJoin(
          warehouseDestination,
          and(
            eq(movements.warehouseDestinationId, warehouseDestination.id),
            eq(warehouseDestination.companyId, companyId)
          )
        )
        .leftJoin(
          responsibleMembership,
          and(
            eq(movements.responsibleUserId, responsibleMembership.userId),
            eq(responsibleMembership.companyId, companyId)
          )
        )
        .leftJoin(users, eq(responsibleMembership.userId, users.id))
        .where(where)
        .orderBy(...orderBy, asc(movements.id))
        .limit(input.perPage)
        .offset(offset);

      const total = await tx
        .select({
          count: count(),
        })
        .from(movements)
        .leftJoin(
          warehouseOrigin,
          and(
            eq(movements.warehouseOriginId, warehouseOrigin.id),
            eq(warehouseOrigin.companyId, companyId)
          )
        )
        .leftJoin(
          warehouseDestination,
          and(
            eq(movements.warehouseDestinationId, warehouseDestination.id),
            eq(warehouseDestination.companyId, companyId)
          )
        )
        .leftJoin(
          responsibleMembership,
          and(
            eq(movements.responsibleUserId, responsibleMembership.userId),
            eq(responsibleMembership.companyId, companyId)
          )
        )
        .leftJoin(users, eq(responsibleMembership.userId, users.id))
        .where(where)
        .then((res) => res[0]?.count ?? 0);

      return {
        data,
        pageCount: Math.ceil(total / input.perPage),
      };
    });
  }

  static async getSummaryById(id: string, companyId: string) {
    const [movement] = await db
      .select({
        ...getTableColumns(movements),
        warehouseOriginName: warehouseOrigin.name,
        warehouseDestinationName: warehouseDestination.name,
        userName: users.name,
      })
      .from(movements)
      .leftJoin(
        warehouseOrigin,
        and(
          eq(movements.warehouseOriginId, warehouseOrigin.id),
          eq(warehouseOrigin.companyId, companyId)
        )
      )
      .leftJoin(
        warehouseDestination,
        and(
          eq(movements.warehouseDestinationId, warehouseDestination.id),
          eq(warehouseDestination.companyId, companyId)
        )
      )
      .leftJoin(
        responsibleMembership,
        and(
          eq(movements.responsibleUserId, responsibleMembership.userId),
          eq(responsibleMembership.companyId, companyId)
        )
      )
      .leftJoin(users, eq(responsibleMembership.userId, users.id))
      .where(and(eq(movements.id, id), eq(movements.companyId, companyId)));

    if (!movement) {
      throw new ServiceError("Movimiento no encontrado");
    }

    return movement;
  }

  static async getById(id: string, companyId: string) {
    const movement = await this.getSummaryById(id, companyId);
    const items = await MovementItemsService.getAllByMovement(id, companyId);
    return { ...movement, items };
  }

  static async create(
    input: CreateMovementRequest,
    companyId: string,
    userId: string
  ) {
    const { idempotencyKey: requestKey, ...data } = input;
    if (!requestKey) {
      return db.transaction((tx) => this.createInTransaction(tx, data, companyId, userId));
    }

    const idempotencyKey = requestKey.toLowerCase();
    const payloadHash = hashMovementPayload(normalizeMovementReferences(data));
    const lockKey = `movement-request:${companyId}:${userId}:${idempotencyKey}`;
    return db.transaction(async (tx) => {
      await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${lockKey}))`);
      const [existing] = await tx
        .select({ movement: movements, payloadHash: movementRequests.payloadHash })
        .from(movementRequests)
        .innerJoin(movements, and(
          eq(movements.companyId, movementRequests.companyId),
          eq(movements.id, movementRequests.movementId)
        ))
        .where(and(
          eq(movementRequests.companyId, companyId),
          eq(movementRequests.actorUserId, userId),
          eq(movementRequests.idempotencyKey, idempotencyKey)
        ));
      if (existing) {
        // Older requests hashed the original UUID spelling.
        if (existing.payloadHash !== payloadHash && existing.payloadHash !== hashMovementPayload(data)) {
          throw new ConflictError(
            "Esta solicitud ya se usó para registrar un movimiento con otros datos.",
            "MOVEMENT_KEY_REUSED"
          );
        }
        return existing.movement;
      }

      const movement = await this.createInTransaction(tx, data, companyId, userId);
      await tx.insert(movementRequests).values({
        actorUserId: userId,
        companyId,
        idempotencyKey,
        movementId: movement.id,
        payloadHash,
      });
      return movement;
    });
  }

  /** Internal only: callers must validate session, permissions, and tenant; derived effects do not require CREATE_MOVEMENT. */
  static async createInTransaction(
    tx: DbTransaction,
    input: CreateMovementSchema,
    companyId: string,
    userId: string,
    { allowInactiveInbound = false, movementId }: {
      allowInactiveInbound?: boolean;
      movementId?: string;
    } = {}
  ) {
    const result = createMovementSchema.safeParse(input);
    if (!result.success) {
      throw new ServiceError(
        result.error.issues[0]?.message ?? "Movimiento inválido."
      );
    }
    const data = normalizeMovementReferences(result.data);
    const requireActiveCatalog = !allowInactiveInbound && requiresActiveMovementCatalog(data.type, data.reason);
    const productIds = [...new Set(data.items.map((item) => item.productId))].sort();
    const variantIds = [...new Set(data.items.map((item) => item.variantId))];

    await enforceDemoQuota(tx, companyId, "movements");
    for (const productId of productIds) {
      const [product] = await tx
        .select({ id: products.id })
        .from(products)
        .where(
          and(eq(products.id, productId), eq(products.companyId, companyId))
        )
        .for("update");
      if (!product) {
        throw new MovementCatalogConflictError({ code: unavailableMovementCatalogCode, field: "productId", productId });
      }
    }

    const warehouseIds = [
      data.warehouseOriginId,
      data.warehouseDestinationId,
    ].filter((id): id is string => Boolean(id));
    const ownedWarehouses = warehouseIds.length
      ? await tx
          .select({ id: warehouses.id, name: warehouses.name, isActive: warehouses.isActive })
          .from(warehouses)
          .where(
            and(
              eq(warehouses.companyId, companyId),
              inArray(warehouses.id, warehouseIds)
            )
          )
          .orderBy(asc(warehouses.id))
          .for("share")
      : [];
    if (data.warehouseOriginId && !ownedWarehouses.some(({ id }) => id === data.warehouseOriginId)) {
      throw new MovementWarehouseUnavailableError("origin");
    }
    const destination = ownedWarehouses.find(({ id }) => id === data.warehouseDestinationId);
    if (data.warehouseDestinationId && !destination) {
      throw new MovementWarehouseUnavailableError("destination");
    }
    if (!allowInactiveInbound && destination?.isActive === false) {
      throw new InactiveWarehouseDestinationError();
    }

    const selectedVariants = await tx
      .select({
        id: productVariants.id, productId: productVariants.productId,
        productName: products.name, variantName: productVariants.name, hasLots: products.hasLots,
        productActive: products.isActive, variantActive: productVariants.isActive,
      })
      .from(productVariants)
      .innerJoin(products, and(eq(productVariants.productId, products.id), eq(products.companyId, companyId)))
      .where(and(
        eq(productVariants.companyId, companyId),
        inArray(productVariants.id, variantIds),
        inArray(productVariants.productId, productIds)
      ))
      .orderBy(asc(productVariants.id))
      .for("share", { of: productVariants });
    const variantsById = new Map(selectedVariants.map((variant) => [variant.id, variant]));
    const trackedProducts = new Set<string>();
    const reservedLotQuantities = new Map<string, number>();
    const inboundByVariant = new Map<string, { quantity: number; label: string }>();
    for (const item of data.items) {
      const variant = variantsById.get(item.variantId);
      if (variant?.productId !== item.productId) {
        throw new MovementCatalogConflictError({
          code: unavailableMovementCatalogCode, field: "variantId",
          productId: item.productId, variantId: item.variantId,
        });
      }
      if (requireActiveCatalog && (!variant.productActive || !variant.variantActive)) {
        throw new MovementCatalogConflictError(!variant.productActive
          ? { code: inactiveMovementCatalogCode, field: "productId", productId: item.productId }
          : { code: inactiveMovementCatalogCode, field: "variantId", productId: item.productId, variantId: item.variantId }
        );
      }
      if (destination) {
        const inbound = inboundByVariant.get(item.variantId);
        inboundByVariant.set(item.variantId, {
          quantity: (inbound?.quantity ?? 0) + item.quantity,
          label: `${variant.productName} · ${variant.variantName}`,
        });
      }
      if (variant.hasLots) trackedProducts.add(item.productId);
      if (data.type === MovementType.ENTRY) {
        if (variant.hasLots && !item.lotId) {
          throw new MovementLotConfigurationError("Debe especificar un lote para este producto");
        }
        if (!variant.hasLots && item.lotId) {
          throw new MovementLotConfigurationError("El producto ya no se gestiona por lotes. Revisa la partida.");
        }
      }
      if (item.lotId) {
        const expectedWarehouseId =
          data.type === MovementType.ENTRY
            ? data.warehouseDestinationId
            : data.warehouseOriginId;
        const [lot] = await tx
          .select({ id: lots.id })
          .from(lots)
          .where(
            and(
              eq(lots.id, item.lotId),
              eq(lots.companyId, companyId),
              eq(lots.productId, item.productId),
              eq(lots.variantId, item.variantId),
              expectedWarehouseId
                ? eq(lots.warehouseId, expectedWarehouseId)
                : undefined
            )
          );
        if (!lot) throw new MovementLotUnavailableError();
        if (data.type !== MovementType.ENTRY) {
          reservedLotQuantities.set(
            item.lotId,
            (reservedLotQuantities.get(item.lotId) ?? 0) + item.quantity
          );
        }
      }
    }

    const stockKeys = data.items.flatMap((item) =>
      (data.type === MovementType.ENTRY
        ? [data.warehouseDestinationId!]
        : data.type === MovementType.EXIT
          ? [data.warehouseOriginId!]
          : [data.warehouseOriginId!, data.warehouseDestinationId!]
      ).map((warehouseId) => ({
        productId: item.productId,
        variantId: item.variantId,
        warehouseId,
      }))
    );
    const orderedStockKeys = [
      ...new Map(
        stockKeys.map((key) => [
          `${key.productId}:${key.variantId}:${key.warehouseId}`,
          key,
        ])
      ).values(),
    ].sort((a, b) =>
      `${a.productId}:${a.variantId}:${a.warehouseId}`.localeCompare(
        `${b.productId}:${b.variantId}:${b.warehouseId}`
      )
    );
    for (const key of orderedStockKeys) {
      await tx
        .insert(stock)
        .values({ companyId, ...key, quantity: 0 })
        .onConflictDoNothing({
          target: [
            stock.companyId,
            stock.productId,
            stock.variantId,
            stock.warehouseId,
          ],
        });
      const [lockedStock] = await tx
        .select({ quantity: stock.quantity })
        .from(stock)
        .where(
          and(
            eq(stock.companyId, companyId),
            eq(stock.productId, key.productId),
            eq(stock.variantId, key.variantId),
            eq(stock.warehouseId, key.warehouseId)
          )
        )
        .for("update");

      if (destination?.id !== key.warehouseId) continue;
      const inbound = inboundByVariant.get(key.variantId);
      const capacity = MAX_INVENTORY_QUANTITY - (lockedStock?.quantity ?? 0);
      if (inbound && inbound.quantity > capacity) {
        const units = capacity === 1 ? "unidad adicional" : "unidades adicionales";
        throw new ConflictError(
          `El almacén «${destination.name}» solo admite ${capacity.toLocaleString(DEFAULT_LOCALE)} ${units} de «${inbound.label}».`
        );
      }
    }

    const items: CreateMovementSchema["items"] = [];
    const eligibleLots = eligibleLotBalance();
    for (const item of data.items) {
      if (!trackedProducts.has(item.productId) || item.lotId || data.type === MovementType.ENTRY) {
        items.push(item);
        continue;
      }
      const warehouseId = data.warehouseOriginId!;
      const candidates = await tx
        .select({
          id: lots.id,
          currentQuantity: lots.currentQuantity,
          expirationDate: lots.expirationDate,
          createdAt: lots.createdAt,
        })
        .from(lots)
        .where(
          and(
            eq(lots.companyId, companyId),
            eq(lots.productId, item.productId),
            eq(lots.variantId, item.variantId),
            eq(lots.warehouseId, warehouseId),
            eligibleLots
          )
        )
        .orderBy(asc(lots.createdAt), asc(lots.id))
        .for("update");
      const allocations = allocateLots(
        candidates.map((lot) => ({
          ...lot,
          currentQuantity: Math.max(0, lot.currentQuantity - (reservedLotQuantities.get(lot.id) ?? 0)),
        })),
        item.quantity
      );
      if (!allocations)
        throw new ServiceError("Stock insuficiente en lotes vigentes");
      for (const allocation of allocations) {
        items.push({
          ...item,
          lotId: allocation.id,
          quantity: allocation.quantity,
        });
        reservedLotQuantities.set(
          allocation.id,
          (reservedLotQuantities.get(allocation.id) ?? 0) + allocation.quantity
        );
      }
    }

    const [movement] = await tx
      .insert(movements)
      .values({
        id: movementId,
        companyId,
        responsibleUserId: userId,
        type: data.type,
        reason: data.reason,
        referenceNumber: data.referenceNumber,
        notes: data.notes,
        warehouseOriginId: data.warehouseOriginId,
        warehouseDestinationId: data.warehouseDestinationId,
      })
      .returning()
      .catch((error: unknown) => {
        if (getUniqueViolationConstraint(error) === "movements_reference_company_unique_idx") {
          throw new MovementReferenceInUseError("Ya existe un movimiento con este número de referencia en la empresa.");
        }
        throw error;
      });

    if (!movement) {
      throw new ServiceError("Error al crear movimiento");
    }

    for (const item of items) {
      const capturedUnitCostCents =
        item.unitCostCents != null ? solesToCents(item.unitCostCents) : null;
      const unitCostCents = capturedUnitCostCents ?? 0;

      const [movementItem] = await tx
        .insert(movementItems)
        .values({
          companyId,
          movementId: movement.id,
          productId: item.productId,
          variantId: item.variantId,
          lotId: item.lotId,
          quantity: item.quantity,
          unitCostCents: capturedUnitCostCents,
        })
        .returning();

      if (!movementItem) {
        throw new ServiceError("Error al crear item de movimiento");
      }

      if (movement.type === MovementType.ENTRY) {
        const stockBefore = await this.updateStockAndLot(
          tx,
          companyId,
          item.productId,
          item.variantId,
          movement.warehouseDestinationId!,
          item.quantity,
          item.lotId ?? null,
          "increase"
        );

        await KardexService.createEntry(tx, {
          companyId,
          movementId: movement.id,
          movementItemId: movementItem.id,
          productId: item.productId,
          variantId: item.variantId,
          warehouseId: movement.warehouseDestinationId!,
          lotId: item.lotId,
          type: movement.type,
          reason: movement.reason,
          quantity: item.quantity,
          previousBalanceQuantity: stockBefore,
          unitCostCents,
          isEntry: true,
        });
      }

      if (movement.type === MovementType.EXIT) {
        const stockBefore = await this.updateStockAndLot(
          tx,
          companyId,
          item.productId,
          item.variantId,
          movement.warehouseOriginId!,
          item.quantity,
          item.lotId ?? null,
          "decrease"
        );

        await KardexService.createEntry(tx, {
          companyId,
          movementId: movement.id,
          movementItemId: movementItem.id,
          productId: item.productId,
          variantId: item.variantId,
          warehouseId: movement.warehouseOriginId!,
          lotId: item.lotId,
          type: movement.type,
          reason: movement.reason,
          quantity: item.quantity,
          previousBalanceQuantity: stockBefore,
          unitCostCents,
          isEntry: false,
        });
      }

      if (movement.type === MovementType.TRANSFER) {
        const destinationLotId = item.lotId
          ? await this.getOrCreateDestinationLot(
              tx,
              item.lotId,
              companyId,
              item.productId,
              item.variantId,
              movement.warehouseDestinationId!
            )
          : null;

        const originStockBefore = await this.updateStockAndLot(
          tx,
          companyId,
          item.productId,
          item.variantId,
          movement.warehouseOriginId!,
          item.quantity,
          item.lotId ?? null,
          "decrease"
        );

        const destinationStockBefore = await this.updateStockAndLot(
          tx,
          companyId,
          item.productId,
          item.variantId,
          movement.warehouseDestinationId!,
          item.quantity,
          destinationLotId,
          "increase"
        );

        const originKardexEntry = await KardexService.createEntry(tx, {
          companyId,
          movementId: movement.id,
          movementItemId: movementItem.id,
          productId: item.productId,
          variantId: item.variantId,
          warehouseId: movement.warehouseOriginId!,
          lotId: item.lotId,
          type: movement.type,
          reason: movement.reason,
          quantity: item.quantity,
          previousBalanceQuantity: originStockBefore,
          unitCostCents,
          isEntry: false,
        });
        if (!originKardexEntry)
          throw new ServiceError("Error al valorizar transferencia");

        await KardexService.createEntry(tx, {
          companyId,
          movementId: movement.id,
          movementItemId: movementItem.id,
          productId: item.productId,
          variantId: item.variantId,
          warehouseId: movement.warehouseDestinationId!,
          lotId: destinationLotId,
          type: movement.type,
          reason: movement.reason,
          quantity: item.quantity,
          previousBalanceQuantity: destinationStockBefore,
          unitCostCents: originKardexEntry.unitCostCents,
          totalCostCents: originKardexEntry.totalCostCents,
          isEntry: true,
        });
      }
    }

    await writeAuditEvent({
      tx,
      companyId,
      actor: { type: "user", id: userId },
      action: "create",
      entityType: "movements",
      entityId: movement.id,
      before: null,
      after: { ...movement, items },
    });

    return movement;
  }

  private static async updateStockAndLot(
    tx: DbTransaction,
    companyId: string,
    productId: string,
    variantId: string,
    warehouseId: string,
    quantity: number,
    lotId: string | null,
    action: "increase" | "decrease"
  ) {
    const qtyChange = action === "increase" ? quantity : -quantity;

    const [existingStock] = await tx
      .select()
      .from(stock)
      .where(
        and(
          eq(stock.companyId, companyId),
          eq(stock.productId, productId),
          eq(stock.variantId, variantId),
          eq(stock.warehouseId, warehouseId)
        )
      )
      .for("update");

    const currentStock = existingStock?.quantity ?? 0;

    if ((existingStock?.reservedQuantity ?? 0) > currentStock) {
      throw new ServiceError("El stock reservado supera el stock disponible");
    }
    const available = currentStock - (existingStock?.reservedQuantity ?? 0);
    if (action === "decrease" && available < quantity) {
      throw new ServiceError(`Stock insuficiente. Saldo sin reservas de ${available}.`);
    }

    await tx
      .insert(stock)
      .values({
        companyId,
        productId,
        variantId,
        warehouseId,
        quantity: action === "increase" ? quantity : 0,
      })
      .onConflictDoUpdate({
        target: [
          stock.companyId,
          stock.productId,
          stock.variantId,
          stock.warehouseId,
        ],

        set: {
          quantity: sql`${stock.quantity} + ${qtyChange}`,
        },
      });

    if (lotId) {
      const [lot] = await tx
        .select()
        .from(lots)
        .where(
          and(
            eq(lots.id, lotId),
            eq(lots.companyId, companyId),
            eq(lots.productId, productId),
            eq(lots.variantId, variantId),
            eq(lots.warehouseId, warehouseId)
          )
        )
        .for("update");

      if (!lot) {
        throw new MovementLotUnavailableError();
      }

      if (action === "decrease" && lot.currentQuantity < quantity) {
        throw new ServiceError("Stock insuficiente en lote");
      }
      if (lot.currentQuantity + qtyChange > MAX_INVENTORY_QUANTITY) {
        throw new ConflictError(`La operación superaría el saldo máximo del lote «${lot.lotNumber}». Revisa la cantidad o el lote.`);
      }

      await tx
        .update(lots)
        .set({
          currentQuantity: sql`${lots.currentQuantity} + ${qtyChange}`,
          initialQuantity:
            action === "increase" && lot.initialQuantity === 0
              ? quantity
              : lot.initialQuantity,
        })
        .where(and(eq(lots.id, lotId), eq(lots.companyId, companyId)));
    }

    return currentStock;
  }

  private static async getOrCreateDestinationLot(
    tx: DbTransaction,
    sourceLotId: string,
    companyId: string,
    productId: string,
    variantId: string,
    warehouseId: string
  ) {
    const [sourceLot] = await tx
      .select()
      .from(lots)
      .where(
        and(
          eq(lots.id, sourceLotId),
          eq(lots.companyId, companyId),
          eq(lots.productId, productId),
          eq(lots.variantId, variantId)
        )
      )
      .for("update");
    if (!sourceLot) throw new ServiceError("Lote no encontrado");

    const destinationScope = and(
      eq(lots.companyId, companyId),
      eq(lots.productId, productId),
      eq(lots.variantId, variantId),
      eq(lots.warehouseId, warehouseId),
      eq(lots.lotNumber, sourceLot.lotNumber)
    );
    const selectDestination = tx
      .select({
        id: lots.id,
        manufactureDate: lots.manufactureDate,
        expirationDate: lots.expirationDate,
      })
      .from(lots)
      .where(destinationScope)
      .for("update");
    let [destinationLot] = await selectDestination;
    if (!destinationLot) {
      const [createdDestination] = await tx
        .insert(lots)
        .values({
          companyId,
          productId,
          variantId,
          warehouseId,
          lotNumber: sourceLot.lotNumber,
          manufactureDate: sourceLot.manufactureDate,
          expirationDate: sourceLot.expirationDate,
          initialQuantity: 0,
          currentQuantity: 0,
        })
        .onConflictDoNothing()
        .returning({ id: lots.id });
      if (createdDestination) return createdDestination.id;
      [destinationLot] = await selectDestination;
    }
    if (!destinationLot) {
      throw new ServiceError("No se pudo preparar el lote de destino");
    }

    for (const field of ["manufactureDate", "expirationDate"] as const) {
      const sourceDate = sourceLot[field];
      const destinationDate = destinationLot[field];
      if ((sourceDate && lotCalendarDay(sourceDate)) !== (destinationDate && lotCalendarDay(destinationDate))) {
        throw new ConflictError(
          `El lote «${sourceLot.lotNumber}» tiene fechas distintas en el almacén de destino. Revisa las fechas de fabricación y vencimiento antes de transferir.`
        );
      }
    }
    return destinationLot.id;
  }
}
