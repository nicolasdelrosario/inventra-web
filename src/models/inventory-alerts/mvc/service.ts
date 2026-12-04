import { and, desc, eq, inArray, sql } from "drizzle-orm";
import type { SelectedFields } from "drizzle-orm/pg-core";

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
const DASHBOARD_ALERT_LIMIT = 5;

const alertFields = {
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
};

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
          type: inventoryAlerts.type,
          productId: inventoryAlerts.productId,
          lotId: inventoryAlerts.lotId,
          quantity: inventoryAlerts.quantity,
          minStock: inventoryAlerts.minStock,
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
      const existingByKey = new Map(existing.map((alert) => [alert.conditionKey, alert]));
      const changedConditions = conditions.filter((condition) => {
        const alert = existingByKey.get(condition.conditionKey);
        return (
          !alert?.isActive ||
          alert.type !== condition.type ||
          alert.productId !== condition.productId ||
          alert.lotId !== condition.lotId ||
          alert.quantity !== condition.quantity ||
          alert.minStock !== condition.minStock
        );
      });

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

      for (let index = 0; index < changedConditions.length; index += RECONCILIATION_BATCH_SIZE) {
        const batch = changedConditions.slice(index, index + RECONCILIATION_BATCH_SIZE);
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
    return this.selectActiveAlerts(companyId, userId, {});
  }

  static async getDashboardSummary(companyId: string, userId: string) {
    await this.reconcile(companyId);
    const alerts = await this.selectActiveAlerts(companyId, userId, {
      total: sql<number>`count(*) over ()`.mapWith(Number),
    }).limit(DASHBOARD_ALERT_LIMIT);
    return { alerts, total: alerts[0]?.total ?? 0 };
  }

  private static selectActiveAlerts<Fields extends SelectedFields>(
    companyId: string,
    userId: string,
    extraFields: Fields
  ) {
    return db
      .select({ ...alertFields, ...extraFields })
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
      .orderBy(desc(inventoryAlerts.lastTriggeredAt), desc(inventoryAlerts.id));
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
