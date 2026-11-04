import { and, desc, eq, inArray, sql } from "drizzle-orm";

import { ServiceError } from "@/core/errors";
import { getInventoryAlertConditions } from "@/models/inventory-alerts/queries";
import { db } from "@/server/db";
import {
  inventoryAlertReads,
  inventoryAlerts,
  lots,
  products,
  warehouses,
} from "@/server/db/schema";

const RECONCILIATION_BATCH_SIZE = 500;

export abstract class InventoryAlertsService {
  static async reconcile(companyId: string, now = new Date()) {
    await db.transaction(async (tx) => {
      // shortcut: inventory writes do not share this lock; concurrent changes appear on the next surface read.
      await tx.execute(
        sql`SELECT pg_advisory_xact_lock(hashtext(${companyId}))`
      );
      const conditions = await getInventoryAlertConditions(companyId, now, tx);
      const existing = await tx
        .select({
          id: inventoryAlerts.id,
          conditionKey: inventoryAlerts.conditionKey,
          isActive: inventoryAlerts.isActive,
        })
        .from(inventoryAlerts)
        .where(eq(inventoryAlerts.companyId, companyId));
      const activeConditions = new Set(conditions.map(({ conditionKey }) => conditionKey));
      const toResolve = existing
        .filter((alert) => alert.isActive && !activeConditions.has(alert.conditionKey))
        .map(({ id }) => id);
      const reactivatedIds = existing
        .filter((alert) => !alert.isActive && activeConditions.has(alert.conditionKey))
        .map(({ id }) => id);

      for (let index = 0; index < toResolve.length; index += RECONCILIATION_BATCH_SIZE) {
        await tx
          .update(inventoryAlerts)
          .set({ isActive: false, resolvedAt: now, updatedAt: now })
          .where(
            and(
              eq(inventoryAlerts.companyId, companyId),
              eq(inventoryAlerts.isActive, true),
              inArray(inventoryAlerts.id, toResolve.slice(index, index + RECONCILIATION_BATCH_SIZE))
            )
          );
      }

      for (let index = 0; index < reactivatedIds.length; index += RECONCILIATION_BATCH_SIZE) {
        await tx
          .delete(inventoryAlertReads)
          .where(inArray(inventoryAlertReads.alertId, reactivatedIds.slice(index, index + RECONCILIATION_BATCH_SIZE)));
      }

      for (let index = 0; index < conditions.length; index += RECONCILIATION_BATCH_SIZE) {
        const batch = conditions.slice(index, index + RECONCILIATION_BATCH_SIZE);
        await tx
          .insert(inventoryAlerts)
          .values(batch.map((condition) => ({
            companyId,
            ...condition,
            isActive: true,
            lastTriggeredAt: now,
          })))
          .onConflictDoUpdate({
            target: [inventoryAlerts.companyId, inventoryAlerts.conditionKey],
            set: {
              type: sql`excluded.type`,
              productId: sql`excluded.product_id`,
              lotId: sql`excluded.lot_id`,
              quantity: sql`excluded.quantity`,
              minStock: sql`excluded.min_stock`,
              isActive: true,
              lastTriggeredAt: sql`CASE WHEN ${inventoryAlerts.isActive} THEN ${inventoryAlerts.lastTriggeredAt} ELSE ${now} END`,
              resolvedAt: null,
              updatedAt: now,
            },
          })
      }
    });
  }

  static async list(companyId: string, userId: string) {
    await this.reconcile(companyId);

    return db
      .select({
        id: inventoryAlerts.id,
        type: inventoryAlerts.type,
        quantity: inventoryAlerts.quantity,
        minStock: inventoryAlerts.minStock,
        createdAt: inventoryAlerts.createdAt,
        lastTriggeredAt: inventoryAlerts.lastTriggeredAt,
        productId: products.id,
        productName: products.name,
        lotId: lots.id,
        lotNumber: lots.lotNumber,
        expirationDate: lots.expirationDate,
        warehouseName: warehouses.name,
        isRead: sql<boolean>`${inventoryAlertReads.id} IS NOT NULL`,
      })
      .from(inventoryAlerts)
      .innerJoin(
        products,
        and(
          eq(products.id, inventoryAlerts.productId),
          eq(products.companyId, companyId)
        )
      )
      .leftJoin(
        lots,
        and(eq(lots.id, inventoryAlerts.lotId), eq(lots.companyId, companyId))
      )
      .leftJoin(
        warehouses,
        and(
          eq(warehouses.id, lots.warehouseId),
          eq(warehouses.companyId, companyId)
        )
      )
      .leftJoin(
        inventoryAlertReads,
        and(
          eq(inventoryAlertReads.alertId, inventoryAlerts.id),
          eq(inventoryAlertReads.userId, userId),
          eq(inventoryAlertReads.companyId, companyId)
        )
      )
      .where(
        and(
          eq(inventoryAlerts.companyId, companyId),
          eq(inventoryAlerts.isActive, true)
        )
      )
      .orderBy(desc(inventoryAlerts.lastTriggeredAt));
  }

  static async markRead(id: string, companyId: string, userId: string) {
    const [alert] = await db
      .select({ id: inventoryAlerts.id })
      .from(inventoryAlerts)
      .where(
        and(
          eq(inventoryAlerts.id, id),
          eq(inventoryAlerts.companyId, companyId),
          eq(inventoryAlerts.isActive, true)
        )
      );
    if (!alert) throw new ServiceError("Notificación no encontrada");

    await db
      .insert(inventoryAlertReads)
      .values({ companyId, alertId: id, userId })
      .onConflictDoNothing();
  }
}
