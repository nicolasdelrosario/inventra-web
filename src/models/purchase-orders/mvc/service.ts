import { and, eq, sql } from "drizzle-orm";

import {
  MovementReason,
  MovementType,
  PurchaseOrderStatus,
} from "@/core/constants";
import { ServiceError } from "@/core/errors";
import { centsToSoles } from "@/lib/money";
import { MovementsService } from "@/models/movements/mvc/service";
import {
  getReceiptQuantitiesByItem,
  sameReceiptItems,
} from "@/models/purchase-order-items/receipt-utils";
import type {
  CreatePurchaseOrderSchema,
  ReceivePurchaseOrderSchema,
} from "@/models/purchase-orders/schemas";
import { db } from "@/server/db";
import {
  lots,
  products,
  productVariants,
  purchaseOrderItems,
  purchaseOrderReceiptItems,
  purchaseOrderReceipts,
  purchaseOrders,
  suppliers,
  warehouses,
} from "@/server/db/schema";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

export abstract class PurchaseOrdersService {
  static async list(companyId: string) {
    return db
      .select()
      .from(purchaseOrders)
      .where(eq(purchaseOrders.companyId, companyId));
  }

  static async getFormOptions(companyId: string) {
    const [companySuppliers, companyWarehouses, variants] = await Promise.all([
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
      db
        .select({
          id: productVariants.id,
          productId: products.id,
          productName: products.name,
          productHasLots: products.hasLots,
          name: productVariants.name,
          sku: productVariants.sku,
          costPriceCents: productVariants.costPriceCents,
        })
        .from(productVariants)
        .innerJoin(
          products,
          and(
            eq(products.id, productVariants.productId),
            eq(products.companyId, companyId)
          )
        )
        .where(
          and(
            eq(productVariants.companyId, companyId),
            eq(productVariants.isActive, true),
            eq(products.isActive, true)
          )
        ),
    ]);
    return {
      suppliers: companySuppliers,
      warehouses: companyWarehouses,
      variants,
    };
  }

  static async get(id: string, companyId: string) {
    const [order] = await db
      .select()
      .from(purchaseOrders)
      .where(
        and(eq(purchaseOrders.id, id), eq(purchaseOrders.companyId, companyId))
      );
    if (!order) throw new ServiceError("Orden de compra no encontrada");
    const [supplier, warehouse] = await Promise.all([
      db
        .select({ name: suppliers.name })
        .from(suppliers)
        .where(
          and(
            eq(suppliers.id, order.supplierId),
            eq(suppliers.companyId, companyId)
          )
        ),
      order.warehouseId
        ? db
            .select({ name: warehouses.name })
            .from(warehouses)
            .where(
              and(
                eq(warehouses.id, order.warehouseId),
                eq(warehouses.companyId, companyId)
              )
            )
        : Promise.resolve([]),
    ]);
    const items = await db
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
      })
      .from(purchaseOrderItems)
      .innerJoin(
        products,
        and(
          eq(products.id, purchaseOrderItems.productId),
          eq(products.companyId, companyId)
        )
      )
      .leftJoin(
        productVariants,
        and(
          eq(productVariants.id, purchaseOrderItems.variantId),
          eq(productVariants.companyId, companyId)
        )
      )
      .where(
        and(
          eq(purchaseOrderItems.purchaseOrderId, id),
          eq(purchaseOrderItems.companyId, companyId)
        )
      );
    return {
      ...order,
      supplierName: supplier[0]?.name,
      warehouseName: warehouse[0]?.name,
      items,
    };
  }

  static async getLotsForOrder(id: string, companyId: string) {
    const [order] = await db
      .select({ warehouseId: purchaseOrders.warehouseId })
      .from(purchaseOrders)
      .where(
        and(eq(purchaseOrders.id, id), eq(purchaseOrders.companyId, companyId))
      );
    if (!order?.warehouseId) return [];
    return db
      .select({
        id: lots.id,
        productId: lots.productId,
        variantId: lots.variantId,
        lotNumber: lots.lotNumber,
      })
      .from(lots)
      .where(
        and(
          eq(lots.companyId, companyId),
          eq(lots.warehouseId, order.warehouseId)
        )
      );
  }

  static async create(
    data: CreatePurchaseOrderSchema,
    companyId: string,
    userId: string
  ) {
    return db.transaction(async (tx) => {
      await this.validateReferences(tx, data, companyId);
      const [order] = await tx
        .insert(purchaseOrders)
        .values({
          companyId,
          supplierId: data.supplierId,
          warehouseId: data.warehouseId,
          number: `PO-${crypto.randomUUID()}`,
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
    });
  }

  static async update(
    id: string,
    data: CreatePurchaseOrderSchema,
    companyId: string
  ) {
    return db.transaction(async (tx) => {
      const order = await this.lockOrder(tx, id, companyId);
      if (order.status !== PurchaseOrderStatus.DRAFT)
        throw new ServiceError("Solo se pueden editar órdenes en borrador");
      await this.validateReferences(tx, data, companyId);
      const [updated] = await tx
        .update(purchaseOrders)
        .set({
          supplierId: data.supplierId,
          warehouseId: data.warehouseId,
          expectedDate: data.expectedDate,
          notes: data.notes,
        })
        .where(eq(purchaseOrders.id, id))
        .returning();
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

  static async send(id: string, companyId: string) {
    const [order] = await db
      .update(purchaseOrders)
      .set({ status: PurchaseOrderStatus.SENT })
      .where(
        and(
          eq(purchaseOrders.id, id),
          eq(purchaseOrders.companyId, companyId),
          eq(purchaseOrders.status, PurchaseOrderStatus.DRAFT)
        )
      )
      .returning();
    if (!order)
      throw new ServiceError(
        "Orden de compra no encontrada o no está en borrador"
      );
    return order;
  }

  static async cancel(id: string, companyId: string) {
    const [order] = await db
      .update(purchaseOrders)
      .set({ status: PurchaseOrderStatus.CANCELLED })
      .where(
        and(
          eq(purchaseOrders.id, id),
          eq(purchaseOrders.companyId, companyId),
          eq(purchaseOrders.status, PurchaseOrderStatus.DRAFT)
        )
      )
      .returning();
    if (!order)
      throw new ServiceError(
        "Orden de compra no encontrada o no está en borrador"
      );
    return order;
  }

  static async receive(
    id: string,
    data: ReceivePurchaseOrderSchema,
    companyId: string,
    userId: string
  ) {
    try {
      return await db.transaction(async (tx) => {
        const order = await this.lockOrder(tx, id, companyId);
        const replay = await this.getReceiptReplay(tx, id, data, companyId);
        if (replay) return replay;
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
        for (const [itemId, quantity] of getReceiptQuantitiesByItem(
          data.items
        )) {
          if (!existing.some((item) => item.id === itemId))
            throw new ServiceError("Partida de orden no encontrada");
          const line = existing.find((item) => item.id === itemId)!;
          if (line.orderedQuantity - line.receivedQuantity < quantity)
            throw new ServiceError(
              "Cantidad recibida excede la cantidad pendiente"
            );
        }
        if (!order.warehouseId)
          throw new ServiceError("La orden no tiene almacén de destino");
        const destinationWarehouseId = order.warehouseId;
        const movement = await MovementsService.createInTransaction(
          tx,
          {
            type: MovementType.ENTRY,
            reason: MovementReason.PURCHASE,
            referenceNumber: order.number,
            notes: `Recepción de orden ${order.number}`,
            warehouseDestinationId: order.warehouseId,
            items: await Promise.all(
              data.items.map(async (requested) => {
                const line = existing.find(
                  (i) => i.id === requested.purchaseOrderItemId
                )!;
                const [product] = await tx
                  .select({ hasLots: products.hasLots })
                  .from(products)
                  .where(
                    and(
                      eq(products.id, line.productId),
                      eq(products.companyId, companyId)
                    )
                  );
                if (!product || !line.variantId)
                  throw new ServiceError("Producto o variante no encontrado");
                if (product.hasLots && !requested.lotId)
                  throw new ServiceError(
                    "Debe especificar un lote para este producto"
                  );
                if (requested.lotId) {
                  const [lot] = await tx
                    .select({ id: lots.id })
                    .from(lots)
                    .where(
                      and(
                        eq(lots.id, requested.lotId),
                        eq(lots.companyId, companyId),
                        eq(lots.productId, line.productId),
                        eq(lots.variantId, line.variantId),
                        eq(lots.warehouseId, destinationWarehouseId)
                      )
                    );
                  if (!lot) throw new ServiceError("Lote no encontrado");
                }
                return {
                  productId: line.productId,
                  variantId: line.variantId,
                  lotId: requested.lotId,
                  quantity: requested.quantity,
                  unitCostCents: centsToSoles(line.unitCostCents),
                };
              })
            ),
          },
          companyId,
          userId
        );
        const [receipt] = await tx
          .insert(purchaseOrderReceipts)
          .values({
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
        for (const i of data.items)
          await tx
            .update(purchaseOrderItems)
            .set({
              receivedQuantity: sql`${purchaseOrderItems.receivedQuantity} + ${i.quantity}`,
            })
            .where(
              and(
                eq(purchaseOrderItems.id, i.purchaseOrderItemId),
                eq(purchaseOrderItems.companyId, companyId)
              )
            );
        const updatedLines = await tx
          .select()
          .from(purchaseOrderItems)
          .where(
            and(
              eq(purchaseOrderItems.purchaseOrderId, id),
              eq(purchaseOrderItems.companyId, companyId)
            )
          );
        await tx
          .update(purchaseOrders)
          .set({
            status: updatedLines.every(
              (i) => i.receivedQuantity >= i.orderedQuantity
            )
              ? PurchaseOrderStatus.RECEIVED
              : PurchaseOrderStatus.PARTIAL,
          })
          .where(
            and(
              eq(purchaseOrders.id, id),
              eq(purchaseOrders.companyId, companyId)
            )
          );
        return { receipt, movementId: movement.id, replayed: false };
      });
    } catch (error) {
      if (!this.isReceiptKeyConflict(error)) throw error;
      const replay = await this.getReceiptReplay(db, id, data, companyId);
      if (replay) return replay;
      throw new ServiceError(
        "La clave de idempotencia ya fue usada con otro contenido"
      );
    }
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
      receipt.purchaseOrderId === id &&
      sameReceiptItems(
        lines,
        data.items.map((item) => ({ ...item, lotId: item.lotId ?? null }))
      );
    if (!same)
      throw new ServiceError(
        "La clave de idempotencia ya fue usada con otro contenido"
      );
    return { receipt, movementId: receipt.movementId, replayed: true };
  }

  private static isReceiptKeyConflict(error: unknown) {
    const candidate = error as {
      code?: unknown;
      constraint?: unknown;
      cause?: { code?: unknown; constraint?: unknown };
    };
    const pgError = candidate.cause?.code ? candidate.cause : candidate;
    return (
      pgError.code === "23505" &&
      pgError.constraint === "purchase_order_receipts_company_key_unique"
    );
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

  private static async validateReferences(
    tx: Tx,
    data: CreatePurchaseOrderSchema,
    companyId: string
  ) {
    const [supplier] = await tx
      .select({ id: suppliers.id })
      .from(suppliers)
      .where(
        and(
          eq(suppliers.id, data.supplierId),
          eq(suppliers.companyId, companyId)
        )
      );
    const [warehouse] = await tx
      .select({ id: warehouses.id })
      .from(warehouses)
      .where(
        and(
          eq(warehouses.id, data.warehouseId),
          eq(warehouses.companyId, companyId)
        )
      );
    if (!supplier || !warehouse)
      throw new ServiceError("Proveedor o almacén no encontrado");
    for (const i of data.items) {
      const [variant] = await tx
        .select({ id: productVariants.id })
        .from(productVariants)
        .innerJoin(
          products,
          and(
            eq(products.id, productVariants.productId),
            eq(products.companyId, companyId)
          )
        )
        .where(
          and(
            eq(productVariants.id, i.variantId),
            eq(productVariants.productId, i.productId),
            eq(productVariants.companyId, companyId)
          )
        );
      if (!variant) throw new ServiceError("Producto o variante no encontrado");
    }
  }
}
