import { and, asc, count, desc, eq, inArray, isNull, or, sql } from "drizzle-orm";
import type { SelectedFields } from "drizzle-orm/pg-core";

import { ConflictError } from "@/core/errors";
import { getInventoryAlertConditions } from "@/models/inventory-alerts/queries";
import type { InventoryAlertType } from "@/models/inventory-alerts/schemas";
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
const ALERT_PAGE_SIZE = 20;
type AlertTransaction = Parameters<Parameters<typeof db.transaction>[0]>[0];
type AlertReader = Pick<AlertTransaction, "select">;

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

function activeInCompany(companyId: string) {
  return and(eq(inventoryAlerts.companyId, companyId), eq(inventoryAlerts.isActive, true));
}

function alertProduct(companyId: string) {
  return and(eq(products.id, inventoryAlerts.productId), eq(products.companyId, companyId));
}

function alertReadByUser(companyId: string, userId: string) {
  return and(
    eq(inventoryAlertReads.alertId, inventoryAlerts.id),
    eq(inventoryAlertReads.userId, userId),
    eq(inventoryAlertReads.companyId, companyId)
  );
}

export async function lockInventoryAlertReconciliation(tx: AlertTransaction, companyId: string) {
  await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${companyId}))`);
}

export abstract class InventoryAlertsService {
  static async reconcile(companyId: string, observedAt?: Date) {
    await db.transaction((tx) => this.reconcileInTransaction(tx, companyId, observedAt));
  }

  private static async reconcileInTransaction(
    tx: AlertTransaction,
    companyId: string,
    observedAt?: Date
  ) {
    // shortcut: inventory writes do not share this lock; concurrent changes appear on the next surface read.
    await lockInventoryAlertReconciliation(tx, companyId);
    const now = observedAt ?? new Date();
    const conditions = await getInventoryAlertConditions(companyId, now, tx);
    const activeConditions = new Set(conditions.map(({ conditionKey }) => conditionKey));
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
      .where(
        and(
          eq(inventoryAlerts.companyId, companyId),
          or(
            eq(inventoryAlerts.isActive, true),
            sql`${inventoryAlerts.conditionKey} = any(${sql.param([...activeConditions])}::text[])`
          )
        )
      );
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

    // Lock parents before writing alert rows, in the same order as inventory operations.
    const productIds = [...new Set(changedConditions.map(({ productId }) => productId))];
    const lotIds = [...new Set(changedConditions.flatMap(({ lotId }) => lotId ? [lotId] : []))];
    const presentProducts = new Set(productIds.length ? (
      await tx.select({ id: products.id }).from(products)
        .where(and(eq(products.companyId, companyId), sql`${products.id} = any(${sql.param(productIds)}::uuid[])`))
        .orderBy(asc(products.id)).for("key share")
    ).map(({ id }) => id) : []);
    const presentLots = new Set(lotIds.length ? (
      await tx.select({ id: lots.id }).from(lots)
        .where(and(eq(lots.companyId, companyId), sql`${lots.id} = any(${sql.param(lotIds)}::uuid[])`))
        .orderBy(asc(lots.createdAt), asc(lots.id)).for("key share")
    ).map(({ id }) => id) : []);
    const writableConditions = changedConditions.filter(
      ({ productId, lotId }) => presentProducts.has(productId) && (!lotId || presentLots.has(lotId))
    );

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

    for (let index = 0; index < writableConditions.length; index += RECONCILIATION_BATCH_SIZE) {
      const batch = writableConditions.slice(index, index + RECONCILIATION_BATCH_SIZE);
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
            lastTriggeredAt: sql`CASE
              WHEN ${inventoryAlerts.isActive} THEN ${inventoryAlerts.lastTriggeredAt}
              ELSE greatest(excluded.last_triggered_at, ${inventoryAlerts.lastTriggeredAt} + interval '1 millisecond')
            END`,
            resolvedAt: null,
            updatedAt: now,
          },
        })
    }
  }

  static async list(companyId: string, userId: string) {
    await this.reconcile(companyId);
    return this.selectActiveAlerts(companyId, userId, {});
  }

  static async listPage(
    companyId: string,
    userId: string,
    { page, unreadOnly = false, type }: {
      page: number;
      unreadOnly?: boolean;
      type?: InventoryAlertType | null;
    }
  ) {
    await this.reconcile(companyId);
    return db.transaction(async (tx) => {
      const counts = await tx
        .select({
          type: inventoryAlerts.type,
          total: count(),
          unread: sql<number>`count(*) filter (where ${inventoryAlertReads.id} is null)`.mapWith(Number),
        })
        .from(inventoryAlerts)
        .innerJoin(products, alertProduct(companyId))
        .leftJoin(inventoryAlertReads, alertReadByUser(companyId, userId))
        .where(activeInCompany(companyId))
        .groupBy(inventoryAlerts.type);

      const typeCounts = type ? counts.filter((row) => row.type === type) : counts;
      const unreadCount = counts.reduce((total, row) => total + row.unread, 0);
      const unreadOfType = typeCounts.reduce((total, row) => total + row.unread, 0);
      const matchingCount = unreadOnly
        ? unreadOfType
        : typeCounts.reduce((total, row) => total + row.total, 0);
      const pageCount = Math.max(1, Math.ceil(matchingCount / ALERT_PAGE_SIZE));
      const currentPage = Math.max(1, Math.min(page, pageCount));
      const alerts = matchingCount === 0 ? [] : await this
        .selectActiveAlerts(companyId, userId, {}, { reader: tx, unreadOnly, type })
        .limit(ALERT_PAGE_SIZE)
        .offset((currentPage - 1) * ALERT_PAGE_SIZE);
      return { alerts, page: currentPage, pageCount, unreadCount, unreadOfType };
    }, { isolationLevel: "repeatable read", accessMode: "read only" });
  }

  static async getDashboardSummary(companyId: string, userId: string) {
    await this.reconcile(companyId);
    const alerts = await this.selectActiveAlerts(companyId, userId, {
      total: sql<number>`count(*) over ()`.mapWith(Number),
    }).limit(DASHBOARD_ALERT_LIMIT);
    return { alerts, total: alerts[0]?.total ?? 0 };
  }

  static async getUnreadCount(companyId: string, userId: string) {
    return db.transaction(async (tx) => {
      await this.reconcileInTransaction(tx, companyId);
      const [result] = await tx
        .select({ unreadCount: count() })
        .from(inventoryAlerts)
        .innerJoin(products, alertProduct(companyId))
        .leftJoin(inventoryAlertReads, alertReadByUser(companyId, userId))
        .where(and(activeInCompany(companyId), isNull(inventoryAlertReads.id)));

      return result?.unreadCount ?? 0;
    });
  }

  private static selectActiveAlerts<Fields extends SelectedFields>(
    companyId: string,
    userId: string,
    extraFields: Fields,
    { reader = db, unreadOnly = false, type }: {
      reader?: AlertReader;
      unreadOnly?: boolean;
      type?: InventoryAlertType | null;
    } = {}
  ) {
    return reader
      .select({ ...alertFields, ...extraFields })
      .from(inventoryAlerts)
      .innerJoin(products, alertProduct(companyId))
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
      .leftJoin(inventoryAlertReads, alertReadByUser(companyId, userId))
      .where(and(
        activeInCompany(companyId),
        type ? eq(inventoryAlerts.type, type) : undefined,
        unreadOnly ? isNull(inventoryAlertReads.id) : undefined
      ))
      .orderBy(desc(inventoryAlerts.lastTriggeredAt), desc(inventoryAlerts.id));
  }

  static async markRead(id: string, companyId: string, userId: string, expectedLastTriggeredAt: string) {
    const changed = await db.transaction(async (tx) => {
      await this.reconcileInTransaction(tx, companyId);
      const [alert] = await tx
        .select({ isActive: inventoryAlerts.isActive, lastTriggeredAt: inventoryAlerts.lastTriggeredAt })
        .from(inventoryAlerts)
        .innerJoin(products, alertProduct(companyId))
        .where(and(eq(inventoryAlerts.id, id), eq(inventoryAlerts.companyId, companyId)))
        .for("key share", { of: inventoryAlerts });
      if (!alert?.isActive || alert.lastTriggeredAt.toISOString() !== expectedLastTriggeredAt) {
        // Conservar lo reconciliado aunque la activación visible ya no se pueda confirmar.
        return true;
      }

      await tx
        .insert(inventoryAlertReads)
        .values({ companyId, alertId: id, userId })
        .onConflictDoNothing();
      return false;
    });
    if (changed) {
      throw new ConflictError("La alerta cambió. Revisa el aviso actualizado antes de marcarlo.");
    }
  }

  static async markAllRead(companyId: string, userId: string) {
    await db.transaction(async (tx) => {
      await this.reconcileInTransaction(tx, companyId);
      const unread = tx
        .select({
          companyId: inventoryAlerts.companyId,
          alertId: inventoryAlerts.id,
          userId: sql`${userId}::uuid`,
        })
        .from(inventoryAlerts)
        .innerJoin(products, alertProduct(companyId))
        .leftJoin(inventoryAlertReads, alertReadByUser(companyId, userId))
        .where(and(activeInCompany(companyId), isNull(inventoryAlertReads.id)))
        .for("key share", { of: inventoryAlerts });

      await tx.execute(sql`
        INSERT INTO ${inventoryAlertReads} (company_id, alert_id, user_id)
        ${unread}
        ON CONFLICT DO NOTHING
      `);
    });
  }
}
