import { and, desc, eq, inArray, not, sql } from "drizzle-orm";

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

export abstract class InventoryAlertsService {
  static async reconcile(companyId: string, now = new Date()) {
    await db.transaction(async (tx) => {
      // shortcut: inventory writes do not share this lock; concurrent changes appear on the next surface read.
      await tx.execute(
        sql`SELECT pg_advisory_xact_lock(hashtext(${companyId}))`
      );
      const conditions = await getInventoryAlertConditions(companyId, now, tx);
      const conditionKeys = conditions.map(
        (condition) => condition.conditionKey
      );

      if (conditionKeys.length) {
        await tx
          .update(inventoryAlerts)
          .set({ isActive: false, resolvedAt: now, updatedAt: now })
          .where(
            and(
              eq(inventoryAlerts.companyId, companyId),
              eq(inventoryAlerts.isActive, true),
              not(inArray(inventoryAlerts.conditionKey, conditionKeys))
            )
          );
      } else {
        await tx
          .update(inventoryAlerts)
          .set({ isActive: false, resolvedAt: now, updatedAt: now })
          .where(
            and(
              eq(inventoryAlerts.companyId, companyId),
              eq(inventoryAlerts.isActive, true)
            )
          );
      }

      for (const condition of conditions) {
        const [existing] = await tx
          .select({
            id: inventoryAlerts.id,
            isActive: inventoryAlerts.isActive,
          })
          .from(inventoryAlerts)
          .where(
            and(
              eq(inventoryAlerts.companyId, companyId),
              eq(inventoryAlerts.conditionKey, condition.conditionKey)
            )
          );

        if (!existing) {
          await tx.insert(inventoryAlerts).values({
            companyId,
            ...condition,
            isActive: true,
            lastTriggeredAt: now,
          });
          continue;
        }

        if (!existing.isActive) {
          await tx
            .delete(inventoryAlertReads)
            .where(eq(inventoryAlertReads.alertId, existing.id));
        }

        await tx
          .update(inventoryAlerts)
          .set({
            ...condition,
            isActive: true,
            lastTriggeredAt: existing.isActive ? undefined : now,
            resolvedAt: null,
            updatedAt: now,
          })
          .where(eq(inventoryAlerts.id, existing.id));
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
