import { createHash } from "node:crypto";

import { and, asc, desc, eq, exists, ilike, inArray, lt, or, sql } from "drizzle-orm";

import {
  MovementReason,
  MovementType,
  PurchaseOrderStatus,
} from "@/core/constants";
import { ConflictError, ServiceError } from "@/core/errors";
import { centsToSoles } from "@/lib/money";
import { idParamsSchema } from "@/lib/schemas";
import { KardexUnvaluedBalanceError } from "@/models/kardex/mvc/service";
import { lotExpirationFields } from "@/models/lots/availability";
import {
  MovementLotConfigurationError,
  MovementLotUnavailableError,
  MovementsService,
} from "@/models/movements/mvc/service";
import {
  getReceiptQuantitiesByItem,
  sameReceiptItems,
} from "@/models/purchase-order-items/receipt-utils";
import { PurchaseOrderDraftConflictError, PurchaseReceiptKeyConflictError } from "@/models/purchase-orders/errors";
import {
  type CreatePurchaseOrderRequest,
  type CreatePurchaseOrderSchema,
  purchaseOrderCreateKeyReused,
  type PurchaseOrdersSearchParams,
  type ReceivePurchaseOrderSchema,
  type UpdatePurchaseOrderSchema,
} from "@/models/purchase-orders/schemas";
import { InactiveWarehouseDestinationError } from "@/models/warehouses/destination-conflict";
import { db, readSnapshot } from "@/server/db";
import {
  lots,
  movements,
  products,
  productVariants,
  purchaseOrderCounters,
  purchaseOrderItems,
  purchaseOrderReceiptItems,
  purchaseOrderReceipts,
  purchaseOrderRequests,
  purchaseOrders,
  suppliers,
  warehouses,
} from "@/server/db/schema";
import { getUniqueViolationConstraint } from "@/server/db/utils";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
type OrderCatalogReference = { productId: string; variantId: string | null };
type ReceiptHistoryAccess = { includeLots: boolean; includeMovements: boolean };
const RECEIPT_HISTORY_PAGE_SIZE = 20;
const PURCHASE_ORDER_PAGE_SIZE = 20;
// The revision must advance even when PostgreSQL timestamps round to the same JavaScript millisecond.
const nextOrderRevision = sql`greatest(clock_timestamp(), ${purchaseOrders.updatedAt} + interval '1 millisecond')`;

function formatOrderNumber(sequence: bigint) {
  return `PO-${sequence.toString().padStart(6, "0")}`;
}

function hashDraftData(data: CreatePurchaseOrderSchema) {
  return createHash("sha256").update(JSON.stringify({
    supplierId: data.supplierId.toLowerCase(),
    warehouseId: data.warehouseId.toLowerCase(),
    expectedDate: data.expectedDate?.toISOString() ?? null,
    notes: data.notes ?? null,
    items: data.items.map((item) => ({
      productId: item.productId.toLowerCase(),
      variantId: item.variantId.toLowerCase(),
      orderedQuantity: item.orderedQuantity,
      unitCostCents: item.unitCostCents,
    })),
  })).digest("hex");
}

export abstract class PurchaseOrdersService {
  static async list(companyId: string) {
    return db
      .select()
      .from(purchaseOrders)
      .where(eq(purchaseOrders.companyId, companyId));
  }

  static async listPage(
    companyId: string,
    { q, status, page, supplierId }: PurchaseOrdersSearchParams
  ) {
    const selectedSupplierId = idParamsSchema.safeParse({ id: supplierId }).data?.id;
    if (supplierId !== null && !selectedSupplierId) return { orders: [], hasNext: false };

    const pattern = `%${q.replace(/[\\%_]/g, "\\$&")}%`;
    const sequence = /^po[- ]+([0-9]{1,19})$/i.exec(q)?.[1];
    const normalizedNumber = sequence ? formatOrderNumber(BigInt(sequence)) : undefined;
    const rows = await db
      .select({
        id: purchaseOrders.id,
        number: purchaseOrders.number,
        status: purchaseOrders.status,
        createdAt: purchaseOrders.createdAt,
        supplierName: suppliers.name,
      })
      .from(purchaseOrders)
      .leftJoin(
        suppliers,
        and(
          eq(suppliers.id, purchaseOrders.supplierId),
          eq(suppliers.companyId, companyId)
        )
      )
      .where(
        and(
          eq(purchaseOrders.companyId, companyId),
          selectedSupplierId ? eq(suppliers.id, selectedSupplierId) : undefined,
          status ? eq(purchaseOrders.status, status) : undefined,
          q ? or(
            normalizedNumber ? eq(purchaseOrders.number, normalizedNumber) : undefined,
            ilike(purchaseOrders.number, pattern),
            ilike(suppliers.name, pattern)
          ) : undefined
        )
      )
      .orderBy(desc(purchaseOrders.createdAt), desc(purchaseOrders.id))
      .limit(PURCHASE_ORDER_PAGE_SIZE + 1)
      .offset((page - 1) * PURCHASE_ORDER_PAGE_SIZE);

    return {
      orders: rows.slice(0, PURCHASE_ORDER_PAGE_SIZE),
      hasNext: rows.length > PURCHASE_ORDER_PAGE_SIZE,
    };
  }

  static async getFormOptions(companyId: string) {
    const [companySuppliers, companyWarehouses] = await Promise.all([
      db
        .select({ id: suppliers.id, name: suppliers.name })
        .from(suppliers)
        .where(
          and(eq(suppliers.companyId, companyId), eq(suppliers.isActive, true))
        ),
      db
        .select({ id: warehouses.id, name: warehouses.name })
        .from(warehouses)
        .where(
          and(
            eq(warehouses.companyId, companyId),
            eq(warehouses.isActive, true)
          )
        ),
    ]);
    return {
      suppliers: companySuppliers,
      warehouses: companyWarehouses,
    };
  }

  static async getVariantOptions(companyId: string, q = "") {
    const search = q.trim().replace(/[\\%_]/g, "\\$&");
    const searchableText = sql`concat_ws(' ', ${products.name}, ${productVariants.name}, ${productVariants.sku})`;

    return db
      .select({
        id: productVariants.id,
        productId: products.id,
        productName: products.name,
        name: productVariants.name,
        sku: productVariants.sku,
        costPriceCents: productVariants.costPriceCents,
      })
      .from(productVariants)
      .innerJoin(products, and(
        eq(products.id, productVariants.productId),
        eq(products.companyId, companyId),
        eq(products.isActive, true)
      ))
      .where(and(
        eq(productVariants.companyId, companyId),
        eq(productVariants.isActive, true),
        search ? ilike(searchableText, `%${search}%`) : undefined
      ))
      .orderBy(
        ...(search ? [desc(ilike(productVariants.sku, search))] : []),
        asc(products.name), asc(productVariants.name), asc(productVariants.id)
      )
      .limit(20);
  }

  static async get(id: string, companyId: string) {
    return readSnapshot((tx) => this.getOrder(tx, id, companyId));
  }

  static async getDetail(
    id: string,
    companyId: string,
    { canReceive, receiptPage, ...historyAccess }: ReceiptHistoryAccess & {
      canReceive: boolean;
      receiptPage?: number;
    }
  ) {
    return readSnapshot(async (tx) => {
      const order = await this.getOrder(tx, id, companyId);
      const isPartial = order.status === PurchaseOrderStatus.PARTIAL;
      const lots = canReceive && (isPartial || order.status === PurchaseOrderStatus.SENT)
        ? await this.getLotsForOrder(id, companyId, tx)
        : [];
      const history = receiptPage !== undefined && (isPartial || order.status === PurchaseOrderStatus.RECEIVED)
        ? await this.getReceiptHistory(id, companyId, receiptPage, historyAccess, tx)
        : null;
      return { order, lots, history };
    });
  }

  private static async getOrder(tx: Tx, id: string, companyId: string) {
    const [summary] = await tx
      .select({
        order: purchaseOrders,
        supplierName: suppliers.name,
        supplierActive: suppliers.isActive,
        warehouseName: warehouses.name,
        warehouseActive: warehouses.isActive,
      })
      .from(purchaseOrders)
      .leftJoin(suppliers, and(
        eq(suppliers.id, purchaseOrders.supplierId),
        eq(suppliers.companyId, companyId)
      ))
      .leftJoin(warehouses, and(
        eq(warehouses.id, purchaseOrders.warehouseId),
        eq(warehouses.companyId, companyId)
      ))
      .where(and(eq(purchaseOrders.id, id), eq(purchaseOrders.companyId, companyId)));
    if (!summary) throw new ServiceError("Orden de compra no encontrada");

    const items = await tx
      .select({
        id: purchaseOrderItems.id,
        companyId: purchaseOrderItems.companyId,
        purchaseOrderId: purchaseOrderItems.purchaseOrderId,
        productId: purchaseOrderItems.productId,
        variantId: purchaseOrderItems.variantId,
        orderedQuantity: purchaseOrderItems.orderedQuantity,
        receivedQuantity: purchaseOrderItems.receivedQuantity,
        unitCostCents: purchaseOrderItems.unitCostCents,
        productName: products.name,
        productHasLots: products.hasLots,
        variantName: productVariants.name,
        variantSku: productVariants.sku,
        catalogActive: sql<boolean>`${products.isActive} and coalesce(${productVariants.isActive}, false)`,
      })
      .from(purchaseOrderItems)
      .innerJoin(products, and(
        eq(products.id, purchaseOrderItems.productId),
        eq(products.companyId, companyId)
      ))
      .leftJoin(productVariants, and(
        eq(productVariants.id, purchaseOrderItems.variantId),
        eq(productVariants.productId, purchaseOrderItems.productId),
        eq(productVariants.companyId, companyId)
      ))
      .where(and(
        eq(purchaseOrderItems.purchaseOrderId, id),
        eq(purchaseOrderItems.companyId, companyId)
      ));
    return {
      ...summary.order,
      supplierName: summary.supplierName ?? undefined,
      supplierActive: summary.supplierActive ?? false,
      warehouseName: summary.warehouseName ?? undefined,
      warehouseActive: summary.warehouseActive ?? false,
      items,
    };
  }

  static async getReceiptHistory(
    orderId: string,
    companyId: string,
    page: number,
    { includeLots, includeMovements }: ReceiptHistoryAccess,
    reader: Tx | typeof db = db
  ) {
    const headers = await reader
      .select({
        id: purchaseOrderReceipts.id,
        createdAt: purchaseOrderReceipts.createdAt,
        movementId: movements.id,
      })
      .from(purchaseOrderReceipts)
      .leftJoin(
        movements,
        and(
          includeMovements ? eq(movements.id, purchaseOrderReceipts.movementId) : sql`false`,
          eq(movements.companyId, companyId)
        )
      )
      .where(
        and(
          eq(purchaseOrderReceipts.companyId, companyId),
          eq(purchaseOrderReceipts.purchaseOrderId, orderId)
        )
      )
      .orderBy(
        desc(purchaseOrderReceipts.createdAt),
        desc(purchaseOrderReceipts.id)
      )
      .limit(RECEIPT_HISTORY_PAGE_SIZE + 1)
      .offset((page - 1) * RECEIPT_HISTORY_PAGE_SIZE);

    const receipts = headers.slice(0, RECEIPT_HISTORY_PAGE_SIZE);
    const lines = receipts.length > 0
      ? await reader
          .select({
            id: purchaseOrderReceiptItems.id,
            receiptId: purchaseOrderReceiptItems.receiptId,
            orderItemId: purchaseOrderReceiptItems.purchaseOrderItemId,
            quantity: purchaseOrderReceiptItems.quantity,
            lotNumber: lots.lotNumber,
          })
          .from(purchaseOrderReceiptItems)
          .innerJoin(
            purchaseOrderItems,
            and(
              eq(purchaseOrderItems.id, purchaseOrderReceiptItems.purchaseOrderItemId),
              eq(purchaseOrderItems.companyId, companyId),
              eq(purchaseOrderItems.purchaseOrderId, orderId)
            )
          )
          .leftJoin(
            lots,
            and(
              includeLots ? eq(lots.id, purchaseOrderReceiptItems.lotId) : sql`false`,
              eq(lots.companyId, companyId),
              eq(lots.productId, purchaseOrderItems.productId),
              eq(lots.variantId, purchaseOrderItems.variantId)
            )
          )
          .where(
            and(
              eq(purchaseOrderReceiptItems.companyId, companyId),
              inArray(purchaseOrderReceiptItems.receiptId, receipts.map(({ id }) => id))
            )
          )
          .orderBy(asc(purchaseOrderItems.id), asc(purchaseOrderReceiptItems.id))
      : [];

    const itemsByReceipt: Record<string, typeof lines> = {};
    for (const line of lines) {
      (itemsByReceipt[line.receiptId] ??= []).push(line);
    }

    return {
      receipts: receipts.map((receipt) => ({
        ...receipt,
        items: itemsByReceipt[receipt.id] ?? [],
      })),
      hasNext: headers.length > RECEIPT_HISTORY_PAGE_SIZE,
    };
  }

  static async getLotsForOrder(id: string, companyId: string, reader: Tx | typeof db = db) {
    const pendingItems = reader
      .select({ id: purchaseOrderItems.id })
      .from(purchaseOrderItems)
      .where(and(
        eq(purchaseOrderItems.purchaseOrderId, id),
        eq(purchaseOrderItems.companyId, companyId),
        eq(purchaseOrderItems.productId, lots.productId),
        eq(purchaseOrderItems.variantId, lots.variantId),
        lt(purchaseOrderItems.receivedQuantity, purchaseOrderItems.orderedQuantity)
      ));
    return reader
      .select({
        id: lots.id,
        productId: lots.productId,
        variantId: lots.variantId,
        lotNumber: lots.lotNumber,
        ...lotExpirationFields(),
      })
      .from(lots)
      .innerJoin(
        purchaseOrders,
        and(
          eq(purchaseOrders.id, id),
          eq(purchaseOrders.companyId, companyId),
          eq(purchaseOrders.warehouseId, lots.warehouseId)
        )
      )
      .where(and(eq(lots.companyId, companyId), exists(pendingItems)))
      .orderBy(asc(lots.lotNumber), asc(lots.id));
  }

  static async create(
    input: CreatePurchaseOrderRequest,
    companyId: string,
    userId: string
  ) {
    const { idempotencyKey: requestKey, ...data } = input;
    if (!requestKey) {
      return db.transaction((tx) => this.createInTransaction(tx, data, companyId, userId));
    }

    const idempotencyKey = requestKey.toLowerCase();
    const payloadHash = hashDraftData(data);
    const lockKey = `purchase-order-request:${companyId.toLowerCase()}:${userId.toLowerCase()}:${idempotencyKey}`;
    return db.transaction(async (tx) => {
      await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${lockKey}))`);
      const [existing] = await tx
        .select({ order: purchaseOrders, payloadHash: purchaseOrderRequests.payloadHash })
        .from(purchaseOrderRequests)
        .innerJoin(purchaseOrders, and(
          eq(purchaseOrders.companyId, purchaseOrderRequests.companyId),
          eq(purchaseOrders.id, purchaseOrderRequests.purchaseOrderId)
        ))
        .where(and(
          eq(purchaseOrderRequests.actorUserId, userId),
          eq(purchaseOrderRequests.companyId, companyId),
          eq(purchaseOrderRequests.idempotencyKey, idempotencyKey)
        ));
      if (existing) {
        if (existing.payloadHash !== payloadHash) {
          throw new ConflictError(
            "Esta solicitud ya se usó para crear un borrador con otros datos.",
            purchaseOrderCreateKeyReused
          );
        }
        return existing.order;
      }

      const order = await this.createInTransaction(tx, data, companyId, userId);
      await tx.insert(purchaseOrderRequests).values({
        actorUserId: userId,
        companyId,
        idempotencyKey,
        purchaseOrderId: order.id,
        payloadHash,
      });
      return order;
    });
  }

  static async createInTransaction(
    tx: Tx,
    data: CreatePurchaseOrderSchema,
    companyId: string,
    userId: string
  ) {
    await this.validateReferences(tx, data, companyId);
    const [counter] = await tx
      .insert(purchaseOrderCounters)
      .values({ companyId, lastNumber: BigInt(1) })
      .onConflictDoUpdate({
        target: purchaseOrderCounters.companyId,
        set: { lastNumber: sql`${purchaseOrderCounters.lastNumber} + 1` },
      })
      .returning({ lastNumber: purchaseOrderCounters.lastNumber });
    if (!counter) throw new ServiceError("No se pudo asignar el número de la orden");

    const [order] = await tx
      .insert(purchaseOrders)
      .values({
        companyId,
        supplierId: data.supplierId,
        warehouseId: data.warehouseId,
        number: formatOrderNumber(counter.lastNumber),
        expectedDate: data.expectedDate,
        notes: data.notes,
        createdById: userId,
      })
      .returning();
    if (!order) throw new ServiceError("Error al crear orden de compra");
    await tx.insert(purchaseOrderItems).values(
      data.items.map((item) => ({
        ...item,
        companyId,
        purchaseOrderId: order.id,
      }))
    );
    return order;
  }

  static async update(
    id: string,
    data: UpdatePurchaseOrderSchema,
    companyId: string
  ) {
    return db.transaction(async (tx) => {
      await this.lockDraft(tx, id, companyId, data.expectedUpdatedAt);
      await this.validateReferences(tx, data, companyId);
      const [updated] = await tx
        .update(purchaseOrders)
        .set({
          supplierId: data.supplierId,
          warehouseId: data.warehouseId,
          expectedDate: data.expectedDate,
          notes: data.notes,
          updatedAt: nextOrderRevision,
        })
        .where(eq(purchaseOrders.id, id))
        .returning();
      if (!updated) throw new ServiceError("Orden de compra no encontrada");
      await tx
        .delete(purchaseOrderItems)
        .where(
          and(
            eq(purchaseOrderItems.purchaseOrderId, id),
            eq(purchaseOrderItems.companyId, companyId)
          )
        );
      await tx.insert(purchaseOrderItems).values(
        data.items.map((item) => ({
          ...item,
          companyId,
          purchaseOrderId: id,
        }))
      );
      return updated;
    });
  }

  static async send(id: string, companyId: string, expectedUpdatedAt: string) {
    return db.transaction((tx) => this.sendInTransaction(tx, id, companyId, expectedUpdatedAt));
  }

  static async sendInTransaction(tx: Tx, id: string, companyId: string, expectedUpdatedAt: string) {
    const draft = await this.lockDraft(tx, id, companyId, expectedUpdatedAt);
    await this.requireActiveSupplier(tx, draft.supplierId, companyId);
    await this.requireActiveWarehouse(tx, draft.warehouseId, companyId);
    const items = await tx
      .select({ productId: purchaseOrderItems.productId, variantId: purchaseOrderItems.variantId })
      .from(purchaseOrderItems)
      .where(and(eq(purchaseOrderItems.purchaseOrderId, id), eq(purchaseOrderItems.companyId, companyId)));
    await this.requireActiveCatalog(tx, items, companyId);

    const [order] = await tx
      .update(purchaseOrders)
      .set({ status: PurchaseOrderStatus.SENT, updatedAt: nextOrderRevision })
      .where(eq(purchaseOrders.id, id))
      .returning();
    if (!order) throw new ServiceError("Orden de compra no encontrada");
    return order;
  }

  static async cancel(id: string, companyId: string, expectedUpdatedAt: string) {
    return db.transaction(async (tx) => {
      await this.lockDraft(tx, id, companyId, expectedUpdatedAt);
      const [order] = await tx
        .update(purchaseOrders)
        .set({ status: PurchaseOrderStatus.CANCELLED, updatedAt: nextOrderRevision })
        .where(eq(purchaseOrders.id, id))
        .returning();
      if (!order) throw new ServiceError("Orden de compra no encontrada");
      return order;
    });
  }

  static async receive(
    id: string,
    data: ReceivePurchaseOrderSchema,
    companyId: string,
    userId: string
  ) {
    try {
      return await db.transaction((tx) =>
        this.receiveInTransaction(tx, id, data, companyId, userId)
      );
    } catch (error) {
      if (getUniqueViolationConstraint(error) !== "purchase_order_receipts_company_key_unique") {
        throw error;
      }
      const replay = await this.getReceiptReplay(db, id, data, companyId);
      if (replay) return replay;
      throw new PurchaseReceiptKeyConflictError();
    }
  }

  static async receiveInTransaction(
    tx: Tx,
    id: string,
    data: ReceivePurchaseOrderSchema,
    companyId: string,
    userId: string
  ) {
    const order = await this.lockOrder(tx, id, companyId);
    const replay = await this.getReceiptReplay(tx, id, data, companyId);
    if (replay) return replay;
    if (
      order.status === PurchaseOrderStatus.RECEIVED ||
      order.status === PurchaseOrderStatus.CANCELLED
    ) {
      throw new ConflictError("La orden ya está cerrada para recepciones");
    }
    if (
      ![PurchaseOrderStatus.SENT, PurchaseOrderStatus.PARTIAL].includes(
        order.status
      )
    )
      throw new ServiceError("La orden no admite recepciones");
    const existing = await tx
      .select()
      .from(purchaseOrderItems)
      .where(
        and(
          eq(purchaseOrderItems.purchaseOrderId, id),
          eq(purchaseOrderItems.companyId, companyId)
        )
      )
      .for("update");
    const orderItems = new Map(existing.map((item) => [item.id, item]));
    const receiptQuantities = getReceiptQuantitiesByItem(data.items);
    for (const [itemId, quantity] of receiptQuantities) {
      const line = orderItems.get(itemId);
      if (!line) throw new ServiceError("Partida de orden no encontrada");
      if (line.orderedQuantity - line.receivedQuantity < quantity)
        throw new ConflictError(
          "Cantidad recibida excede la cantidad pendiente"
        );
    }
    if (!order.warehouseId)
      throw new ConflictError("La orden no tiene un almacén de destino asignado.");
    const receiptId = crypto.randomUUID();
    const movement = await MovementsService.createInTransaction(
      tx,
      {
        type: MovementType.ENTRY,
        reason: MovementReason.PURCHASE,
        referenceNumber: `${order.number}/${receiptId}`,
        notes: `Recepción de orden ${order.number}`,
        warehouseDestinationId: order.warehouseId,
        items: data.items.map((requested) => {
          const line = orderItems.get(requested.purchaseOrderItemId.toLowerCase())!;
          if (!line.variantId)
            throw new ConflictError("Una partida de la recepción no tiene una variante asignada.");
          return {
            productId: line.productId,
            variantId: line.variantId,
            lotId: requested.lotId,
            quantity: requested.quantity,
            unitCostCents: centsToSoles(line.unitCostCents),
          };
        }),
      },
      companyId,
      userId,
      { allowInactiveInbound: true }
    ).catch((error: unknown) => {
      if (
        error instanceof MovementLotConfigurationError ||
        error instanceof KardexUnvaluedBalanceError
      ) {
        throw new ConflictError(error.message);
      }
      if (error instanceof MovementLotUnavailableError) {
        throw new ConflictError("Un lote de la recepción ya no está disponible. Revisa los lotes de la partida.");
      }
      throw error;
    });
    const [receipt] = await tx
      .insert(purchaseOrderReceipts)
      .values({
        id: receiptId,
        companyId,
        purchaseOrderId: id,
        idempotencyKey: data.idempotencyKey,
        movementId: movement.id,
        receivedById: userId,
      })
      .returning();
    if (!receipt) throw new ServiceError("Error al registrar recepción");
    await tx.insert(purchaseOrderReceiptItems).values(
      data.items.map((i) => ({
        companyId,
        receiptId: receipt.id,
        purchaseOrderItemId: i.purchaseOrderItemId,
        quantity: i.quantity,
        lotId: i.lotId ?? null,
      }))
    );
    for (const [itemId, quantity] of receiptQuantities)
      await tx
        .update(purchaseOrderItems)
        .set({
          receivedQuantity: sql`${purchaseOrderItems.receivedQuantity} + ${quantity}`,
        })
        .where(
          and(
            eq(purchaseOrderItems.id, itemId),
            eq(purchaseOrderItems.companyId, companyId)
          )
        );
    await tx
      .update(purchaseOrders)
      .set({
        status: existing.every(
          (i) => i.receivedQuantity + (receiptQuantities.get(i.id) ?? 0) >= i.orderedQuantity
        )
          ? PurchaseOrderStatus.RECEIVED
          : PurchaseOrderStatus.PARTIAL,
      })
      .where(
        and(eq(purchaseOrders.id, id), eq(purchaseOrders.companyId, companyId))
      );
    return { receipt, movementId: movement.id, replayed: false };
  }

  private static async getReceiptReplay(
    tx: Tx | typeof db,
    id: string,
    data: ReceivePurchaseOrderSchema,
    companyId: string
  ) {
    const [receipt] = await tx
      .select()
      .from(purchaseOrderReceipts)
      .where(
        and(
          eq(purchaseOrderReceipts.companyId, companyId),
          eq(purchaseOrderReceipts.idempotencyKey, data.idempotencyKey)
        )
      );
    if (!receipt) return null;
    const lines = await tx
      .select()
      .from(purchaseOrderReceiptItems)
      .where(eq(purchaseOrderReceiptItems.receiptId, receipt.id));
    const same =
      receipt.purchaseOrderId === id.toLowerCase() &&
      sameReceiptItems(
        lines,
        data.items.map((item) => ({ ...item, lotId: item.lotId ?? null }))
      );
    if (!same) throw new PurchaseReceiptKeyConflictError();
    return { receipt, movementId: receipt.movementId, replayed: true };
  }

  private static async lockOrder(tx: Tx, id: string, companyId: string) {
    const [order] = await tx
      .select()
      .from(purchaseOrders)
      .where(
        and(eq(purchaseOrders.id, id), eq(purchaseOrders.companyId, companyId))
      )
      .for("update");
    if (!order) throw new ServiceError("Orden de compra no encontrada");
    return order;
  }

  private static async lockDraft(tx: Tx, id: string, companyId: string, expectedUpdatedAt: string) {
    const order = await this.lockOrder(tx, id, companyId);
    if (order.updatedAt.toISOString() !== expectedUpdatedAt) {
      throw new PurchaseOrderDraftConflictError();
    }
    if (order.status !== PurchaseOrderStatus.DRAFT) {
      throw new ServiceError("La orden ya no está en borrador");
    }
    return order;
  }

  private static async requireActiveSupplier(
    tx: Tx,
    supplierId: string,
    companyId: string
  ) {
    const [supplier] = await tx
      .select({ isActive: suppliers.isActive })
      .from(suppliers)
      .where(
        and(
          eq(suppliers.id, supplierId),
          eq(suppliers.companyId, companyId)
        )
      )
      .for("share");
    if (!supplier) throw new ServiceError("Proveedor o almacén no encontrado");
    if (!supplier.isActive) {
      throw new ConflictError(
        "El proveedor está inactivo. Selecciona un proveedor activo."
      );
    }
  }

  private static async requireActiveWarehouse(
    tx: Tx,
    warehouseId: string | null,
    companyId: string
  ) {
    if (!warehouseId) {
      throw new ConflictError("El borrador necesita un almacén de destino para registrar el envío.");
    }
    const [warehouse] = await tx
      .select({ isActive: warehouses.isActive })
      .from(warehouses)
      .where(
        and(
          eq(warehouses.id, warehouseId),
          eq(warehouses.companyId, companyId)
        )
      )
      .for("share");
    if (!warehouse)
      throw new ServiceError("Proveedor o almacén no encontrado");
    if (!warehouse.isActive)
      throw new InactiveWarehouseDestinationError();
  }

  private static async validateReferences(
    tx: Tx,
    data: CreatePurchaseOrderSchema,
    companyId: string
  ) {
    await this.requireActiveSupplier(tx, data.supplierId, companyId);
    await this.requireActiveWarehouse(tx, data.warehouseId, companyId);
    await this.requireActiveCatalog(tx, data.items, companyId);
  }

  private static async requireActiveCatalog(
    tx: Tx,
    items: OrderCatalogReference[],
    companyId: string
  ) {
    const variantIds = items.flatMap(({ variantId }) => variantId ? [variantId.toLowerCase()] : []);
    if (!items.length || variantIds.length !== items.length) {
      throw new ConflictError("Guarda al menos una partida y selecciona una variante activa para cada una.");
    }
    const productIds = items.map(({ productId }) => productId.toLowerCase());
    const ownedProducts = await tx
      .select({ id: products.id, isActive: products.isActive })
      .from(products)
      .where(and(eq(products.companyId, companyId), inArray(products.id, [...new Set(productIds)])))
      .orderBy(asc(products.id))
      .for("share");
    const ownedVariants = await tx
      .select({
        id: productVariants.id,
        productId: productVariants.productId,
        isActive: productVariants.isActive,
        sku: productVariants.sku,
      })
      .from(productVariants)
      .where(and(eq(productVariants.companyId, companyId), inArray(productVariants.id, [...new Set(variantIds)])))
      .orderBy(asc(productVariants.id))
      .for("share");
    const productsById = new Map(ownedProducts.map((product) => [product.id, product]));
    const variantsById = new Map(ownedVariants.map((variant) => [variant.id, variant]));
    for (const { productId, variantId } of items) {
      const product = productsById.get(productId.toLowerCase());
      const variant = variantsById.get(variantId?.toLowerCase() ?? "");
      if (!product || variant?.productId !== product.id) {
        throw new ServiceError("Producto o variante no encontrado");
      }
      if (!product.isActive || !variant.isActive) {
        throw new ConflictError(`La partida con SKU «${variant.sku}» está inactiva para compras. Selecciona una variante activa.`);
      }
    }
  }
}
