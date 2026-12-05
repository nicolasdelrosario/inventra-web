import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { setTimeout as wait } from "node:timers/promises";

import { and, eq, inArray, sql } from "drizzle-orm";

import { ConflictError } from "../src/core/errors";
import { prepareTestSchema } from "./helpers/postgres-schema";

const databaseUrl = process.env.TEST_DATABASE_URL;

test(
  "inventory alerts reconcile idempotently with tenant and per-user read isolation",
  {
    skip: !databaseUrl
      ? "Set TEST_DATABASE_URL to a disposable loopback tenant_test PostgreSQL database"
      : false,
  },
  async (t) => {
    const target = new URL(databaseUrl!);
    assert.ok(["127.0.0.1", "localhost", "::1"].includes(target.hostname));
    assert.equal(target.pathname, "/tenant_test");
    assert.equal(process.env.INTEGRATION_ALLOW_SCHEMA_RESET, "1");
    Object.assign(process.env, {
      NODE_ENV: "test",
      DATABASE_URL: databaseUrl,
      JWT_SECRET: "inventory-alert-test-secret-never-use-in-production",
      COOKIE_SECURE: "false",
      NEXT_PUBLIC_API_URL: "http://localhost:3000",
    });

    const { Client } = await import("pg");
    const client = new Client({ connectionString: databaseUrl });
    await client.connect();
    let integrationDb: { $client: { end: () => Promise<void> } } | undefined;
    try {
      await prepareTestSchema(client, databaseUrl!, ["inventory_alerts", "inventory_alert_reads"]);

      const [{ db }, schema, { InventoryAlertsService }] = await Promise.all([
        import("../src/server/db/index"),
        import("../src/server/db/schema"),
        import("../src/models/inventory-alerts/mvc/service"),
      ]);
      integrationDb = db;
      const marker = randomUUID();
      const [company, otherCompany] = await Promise.all([
        db
          .insert(schema.companies)
          .values({ name: `Alert test ${marker}`, country: "PE" })
          .returning()
          .then((rows) => rows[0]),
        db
          .insert(schema.companies)
          .values({ name: `Alert other ${marker}`, country: "PE" })
          .returning()
          .then((rows) => rows[0]),
      ]);
      const users = await db
        .insert(schema.users)
        .values([
          {
            name: "Alert",
            paternalLastName: "User",
            maternalLastName: "One",
            email: `alert-one-${marker}@example.test`,
            password: "unused-test-password",
          },
          {
            name: "Alert",
            paternalLastName: "User",
            maternalLastName: "Two",
            email: `alert-two-${marker}@example.test`,
            password: "unused-test-password",
          },
        ])
        .returning();
      if (!company || !otherCompany || users.length !== 2)
        throw new Error("Failed to create inventory-alert fixtures");

      const [warehouseA, warehouseB] = await db
        .insert(schema.warehouses)
        .values([
          { companyId: company.id, name: `Warehouse A ${marker}` },
          { companyId: company.id, name: `Warehouse B ${marker}` },
        ])
        .returning();
      const [product] = await db
        .insert(schema.products)
        .values({
          companyId: company.id,
          name: `Low product ${marker}`,
          sku: `alert-${marker}`,
          minStock: 5,
        })
        .returning();
      const [otherProduct] = await db
        .insert(schema.products)
        .values({
          companyId: otherCompany.id,
          name: `Other low product ${marker}`,
          sku: `other-alert-${marker}`,
          minStock: 10,
        })
        .returning();
      if (!warehouseA || !warehouseB || !product || !otherProduct)
        throw new Error("Failed to create inventory-alert products/warehouses");
      const [variant, otherVariant] = await db
        .insert(schema.productVariants)
        .values([
          {
            companyId: company.id,
            productId: product.id,
            name: `Variant ${marker}`,
            sku: `variant-alert-${marker}`,
          },
          {
            companyId: otherCompany.id,
            productId: otherProduct.id,
            name: `Other variant ${marker}`,
            sku: `other-variant-alert-${marker}`,
          },
        ])
        .returning();
      if (!variant || !otherVariant)
        throw new Error("Failed to create inventory-alert variants");

      const stockRows = await db
        .insert(schema.stock)
        .values([
          {
            companyId: company.id,
            productId: product.id,
            variantId: variant.id,
            warehouseId: warehouseA.id,
            quantity: 2,
          },
          {
            companyId: company.id,
            productId: product.id,
            variantId: variant.id,
            warehouseId: warehouseB.id,
            quantity: 2,
          },
          {
            companyId: otherCompany.id,
            productId: otherProduct.id,
            variantId: otherVariant.id,
            warehouseId: (
              await db
                .insert(schema.warehouses)
                .values({
                  companyId: otherCompany.id,
                  name: `Other warehouse ${marker}`,
                })
                .returning()
            )[0]!.id,
            quantity: 0,
          },
        ])
        .returning();
      assert.equal(stockRows.length, 3);

      const now = new Date();
      const dateInLima = new Intl.DateTimeFormat("en-CA", {
        timeZone: "America/Lima",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).format(now);
      const expirationDate = new Date(`${dateInLima}T00:00:00.000Z`);
      expirationDate.setUTCDate(expirationDate.getUTCDate() + 30);
      const [expiringLot] = await db
        .insert(schema.lots)
        .values({
          companyId: company.id,
          productId: product.id,
          variantId: variant.id,
          warehouseId: warehouseA.id,
          lotNumber: `expiring-${marker}`,
          expirationDate,
          initialQuantity: 3,
          currentQuantity: 3,
        })
        .returning();
      if (!expiringLot) throw new Error("Failed to create expiry fixture");

      await db.insert(schema.lots).values({
        companyId: company.id,
        productId: product.id,
        variantId: variant.id,
        warehouseId: warehouseB.id,
        lotNumber: expiringLot.lotNumber,
        initialQuantity: 0,
        currentQuantity: 0,
      });
      const [{ lotsSearchParamsCache }, { LotsService }] = await Promise.all([
        import("../src/models/lots/schemas"),
        import("../src/models/lots/mvc/service"),
      ]);
      for (const filterFlag of [undefined, "advancedFilters", "commandFilters"]) {
        const search = lotsSearchParamsCache.parse({ lotId: expiringLot.id, filterFlag, perPage: "1" });
        const match = await LotsService.getAll(search, company.id);
        assert.deepEqual(match.data.map((lot) => lot.id), [expiringLot.id]);
        assert.equal(match.pageCount, 1);
      }
      for (const lotId of ["invalid-lot", randomUUID()]) {
        const search = lotsSearchParamsCache.parse({ lotId });
        assert.deepEqual(await LotsService.getAll(search, company.id), { data: [], pageCount: 0 });
      }
      const foreignLot = lotsSearchParamsCache.parse({ lotId: expiringLot.id });
      assert.deepEqual(await LotsService.getAll(foreignLot, otherCompany.id), { data: [], pageCount: 0 });

      const nextDay = new Date(expirationDate);
      nextDay.setUTCDate(nextDay.getUTCDate() + 1);
      const todayStart = new Date(`${dateInLima}T05:00:00.000Z`);
      const tomorrowStart = new Date(todayStart.getTime() + 24 * 60 * 60 * 1000);
      const [lateLot, tomorrowLot] = await db.insert(schema.lots).values([
        {
          companyId: company.id, productId: product.id, variantId: variant.id,
          warehouseId: warehouseA.id, lotNumber: `late-${marker}`,
          expirationDate: new Date(nextDay.getTime() - 1),
          createdAt: new Date(todayStart.getTime() - 1),
          initialQuantity: 0, currentQuantity: 0,
        },
        {
          companyId: company.id, productId: product.id, variantId: variant.id,
          warehouseId: warehouseA.id, lotNumber: `tomorrow-${marker}`,
          expirationDate: nextDay, initialQuantity: 0, currentQuantity: 0,
          createdAt: todayStart,
        },
      ]).returning({ id: schema.lots.id });
      const { getInventoryAlertConditions } = await import("../src/models/inventory-alerts/queries");
      const boundaryLotIds = [lateLot!.id, tomorrowLot!.id];
      await db.transaction(async (tx) => {
        await tx.update(schema.lots).set({ initialQuantity: 1, currentQuantity: 1 })
          .where(inArray(schema.lots.id, boundaryLotIds));
        const alertsAtBoundary = await getInventoryAlertConditions(company.id, todayStart, tx);
        assert.deepEqual(
          alertsAtBoundary.filter(({ lotId }) => lotId && boundaryLotIds.includes(lotId))
            .map(({ lotId, type }) => ({ lotId, type })),
          [{ lotId: lateLot!.id, type: "lot_expiring" }]
        );
        await tx.update(schema.lots).set({ initialQuantity: 0, currentQuantity: 0 })
          .where(inArray(schema.lots.id, boundaryLotIds));
      });
      const dayKey = String(expirationDate.getTime());
      const limaMidnight = String(expirationDate.getTime() + 5 * 60 * 60 * 1000);
      const expectedLots = [expiringLot.id, lateLot!.id].sort();
      for (const key of [dayKey, limaMidnight]) {
        const range = lotsSearchParamsCache.parse({ expirationDate: `${key},${key}` });
        const result = await LotsService.getAll(range, company.id);
        assert.deepEqual(result.data.map((lot) => lot.id).sort(), expectedLots);
      }
      for (const filterFlag of ["advancedFilters", "commandFilters"]) {
        for (const [operator, expected] of [
          ["eq", expectedLots], ["lt", []], ["gt", [tomorrowLot!.id]],
        ] as const) {
          const filters = [{ id: "expirationDate", variant: "dateRange", operator, value: dayKey, filterId: "date-test" }];
          const search = lotsSearchParamsCache.parse({ filterFlag, filters: JSON.stringify(filters) });
          const result = await LotsService.getAll(search, company.id);
          assert.deepEqual(result.data.map((lot) => lot.id).sort(), expected);
        }
      }

      await db.update(schema.lots).set({ createdAt: tomorrowStart })
        .where(eq(schema.lots.id, expiringLot.id));
      const relativeMatches = async (id: string, value: string) => {
        const filters = [{ id, variant: "dateRange", operator: "isRelativeToToday", value, filterId: "relative" }];
        const search = lotsSearchParamsCache.parse({ filterFlag: "advancedFilters", filters: JSON.stringify(filters) });
        const result = await LotsService.getAll(search, company.id);
        return result.data.map((lot) => lot.id).sort();
      };
      t.mock.timers.enable({ apis: ["Date"], now: new Date(`${dateInLima}T12:00:00.000Z`) });
      try {
        assert.deepEqual(await relativeMatches("expirationDate", "30 days"), expectedLots);
        const createdToday = await relativeMatches("createdAt", "0 days");
        assert.ok(createdToday.includes(tomorrowLot!.id));
        assert.ok(!createdToday.includes(lateLot!.id));
        assert.ok(!createdToday.includes(expiringLot.id));
        assert.deepEqual(await relativeMatches("createdAt", dayKey), []);
      } finally {
        t.mock.timers.reset();
      }

      const alerts = await InventoryAlertsService.list(
        company.id,
        users[0]!.id
      );
      assert.deepEqual(alerts.map((alert) => alert.type).sort(), [
        "lot_expiring",
        "stock_low",
      ]);
      assert.ok(alerts.every((alert) => !alert.productName.includes("Other")));
      const otherTenantAlerts = await InventoryAlertsService.list(
        otherCompany.id,
        users[0]!.id
      );
      assert.ok(otherTenantAlerts.length > 0);
      assert.ok(otherTenantAlerts.every((alert) => alert.productId === otherProduct.id));
      const lowStockAlert = alerts.find((alert) => alert.type === "stock_low")!;
      const expiringAlert = alerts.find(
        (alert) => alert.type === "lot_expiring"
      )!;
      assert.equal(lowStockAlert.quantity, 4);
      assert.equal(expiringAlert.lotId, expiringLot.id);

      await t.test("a mislinked position cannot resolve an active low-stock alert", async () => {
        const [mislinked] = await db.insert(schema.stock).values({
          companyId: company.id, productId: product.id, variantId: otherVariant.id,
          warehouseId: warehouseA.id, quantity: 10,
        }).returning({ id: schema.stock.id });
        assert.ok(mislinked);
        try {
          const summary = await InventoryAlertsService.getDashboardSummary(company.id, users[0]!.id);
          const shortage = summary.alerts.find(({ type }) => type === "stock_low");
          assert.equal(shortage?.id, lowStockAlert.id);
          assert.equal(shortage?.quantity, 4);
          assert.equal(summary.total, 2);
        } finally {
          await db.delete(schema.stock).where(eq(schema.stock.id, mislinked.id));
        }
      });

      const [{ stockSearchParamsCache }, { StocksService }] = await Promise.all([
        import("../src/models/stocks/schemas"),
        import("../src/models/stocks/mvc/service"),
      ]);
      const expectedPositions = stockRows.slice(0, 2).map(({ id }) => id).sort();
      for (const filterFlag of [undefined, "advancedFilters", "commandFilters"]) {
        const query = stockSearchParamsCache.parse({
          stockProductId: lowStockAlert.productId,
          filterFlag,
          perPage: "1",
        });
        const pages: Awaited<ReturnType<typeof StocksService.getAll>>[] = await Promise.all([
          StocksService.getAll(query, company.id),
          StocksService.getAll({ ...query, page: 2 }, company.id),
        ]);
        assert.deepEqual(pages.map(({ pageCount }) => pageCount), [2, 2]);
        assert.deepEqual(pages.flatMap(({ data }) => data.map(({ id }) => id)).sort(), expectedPositions);
      }
      for (const stockProductId of [otherProduct.id, randomUUID(), "invalid-product"]) {
        const query = stockSearchParamsCache.parse({ stockProductId });
        assert.deepEqual(await StocksService.getAll(query, company.id), { data: [], pageCount: 0 });
      }

      const unreadCount = (companyId: string, userId = users[0]!.id) =>
        InventoryAlertsService.getUnreadCount(companyId, userId);
      assert.equal(await unreadCount(company.id), 2);
      assert.equal(await unreadCount(otherCompany.id), otherTenantAlerts.length);

      const alertVersions = () => db
        .select({ id: schema.inventoryAlerts.id, version: sql<string>`xmin::text` })
        .from(schema.inventoryAlerts)
        .where(eq(schema.inventoryAlerts.companyId, company.id))
        .orderBy(schema.inventoryAlerts.id);
      const initialVersions = await alertVersions();
      await Promise.all(
        Array.from({ length: 4 }, (_, index) =>
          index % 2 === 0
            ? InventoryAlertsService.list(company.id, users[0]!.id)
            : unreadCount(company.id)
        )
      );
      assert.deepEqual(await alertVersions(), initialVersions);

      await InventoryAlertsService.markRead(
        lowStockAlert.id,
        company.id,
        users[0]!.id,
        lowStockAlert.lastTriggeredAt.toISOString()
      );
      const userOneAlerts = await InventoryAlertsService.list(
        company.id,
        users[0]!.id
      );
      const userTwoAlerts = await InventoryAlertsService.list(
        company.id,
        users[1]!.id
      );
      assert.equal(
        userOneAlerts.find((alert) => alert.id === lowStockAlert.id)?.isRead,
        true
      );
      assert.equal(
        userTwoAlerts.find((alert) => alert.id === lowStockAlert.id)?.isRead,
        false
      );
      assert.equal(await unreadCount(company.id), 1);
      assert.equal(await unreadCount(company.id, users[1]!.id), 2);

      await Promise.all(
        Array.from({ length: 2 }, () =>
          InventoryAlertsService.markAllRead(company.id, users[0]!.id)
        )
      );
      assert.equal(await unreadCount(company.id), 0);
      assert.equal(await unreadCount(company.id, users[1]!.id), 2);
      assert.equal(await unreadCount(otherCompany.id), otherTenantAlerts.length);
      assert.ok((await InventoryAlertsService.list(company.id, users[0]!.id))
        .every((alert) => alert.isRead));
      assert.deepEqual(
        await db
          .select({ quantity: schema.stock.quantity })
          .from(schema.stock)
          .where(eq(schema.stock.companyId, company.id))
          .then((rows) => rows.map((row) => row.quantity).sort()),
        [2, 2],
        "Reading notifications never changes inventory"
      );
      await assert.rejects(
        InventoryAlertsService.markRead(
          lowStockAlert.id,
          otherCompany.id,
          users[0]!.id,
          lowStockAlert.lastTriggeredAt.toISOString()
        ),
        ConflictError
      );
      await assert.rejects(
        db.insert(schema.inventoryAlertReads).values({
          companyId: otherCompany.id,
          alertId: lowStockAlert.id,
          userId: users[0]!.id,
        })
      );

      await db
        .update(schema.stock)
        .set({ quantity: 1 })
        .where(eq(schema.stock.id, stockRows[0]!.id));
      const updatedAlert = (await InventoryAlertsService.list(company.id, users[0]!.id))
        .find((alert) => alert.id === lowStockAlert.id);
      assert.equal(updatedAlert?.quantity, 3);
      assert.equal(updatedAlert?.isRead, true);
      assert.deepEqual(updatedAlert?.lastTriggeredAt, lowStockAlert.lastTriggeredAt);

      await db
        .update(schema.stock)
        .set({ quantity: 3 })
        .where(eq(schema.stock.id, stockRows[0]!.id));
      await db
        .update(schema.stock)
        .set({ quantity: 2 })
        .where(eq(schema.stock.id, stockRows[1]!.id));
      await db
        .update(schema.lots)
        .set({ currentQuantity: 0 })
        .where(eq(schema.lots.id, expiringLot.id));
      await assert.rejects(
        InventoryAlertsService.markRead(
          lowStockAlert.id, company.id, users[1]!.id, lowStockAlert.lastTriggeredAt.toISOString()
        ),
        /La alerta cambió/
      );
      assert.deepEqual(
        await db.select({ active: schema.inventoryAlerts.isActive })
          .from(schema.inventoryAlerts).where(eq(schema.inventoryAlerts.id, lowStockAlert.id)),
        [{ active: false }],
        "the conflict commits the locally observed resolution"
      );
      assert.equal(
        (await InventoryAlertsService.list(company.id, users[0]!.id)).length,
        0
      );
      await InventoryAlertsService.markAllRead(company.id, users[1]!.id);
      assert.equal(await unreadCount(company.id, users[1]!.id), 0);
      assert.deepEqual(
        await db
          .select({ id: schema.inventoryAlertReads.id })
          .from(schema.inventoryAlertReads)
          .where(eq(schema.inventoryAlertReads.userId, users[1]!.id)),
        []
      );
      assert.deepEqual(
        await InventoryAlertsService.getDashboardSummary(company.id, users[0]!.id),
        { total: 0, alerts: [] }
      );
      assert.equal(
        await db
          .select({ id: schema.inventoryAlerts.id })
          .from(schema.inventoryAlerts)
          .where(eq(schema.inventoryAlerts.companyId, company.id))
          .then((rows) => rows.length),
        2,
        "Resolving conditions keeps their records for the next recurrence"
      );

      await db
        .update(schema.stock)
        .set({ quantity: 1 })
        .where(eq(schema.stock.id, stockRows[1]!.id));
      await db
        .update(schema.lots)
        .set({ currentQuantity: 3 })
        .where(eq(schema.lots.id, expiringLot.id));
      await InventoryAlertsService.reconcile(company.id, lowStockAlert.lastTriggeredAt);
      const recurringAlerts = await InventoryAlertsService.list(
        company.id,
        users[0]!.id
      );
      assert.equal(recurringAlerts.length, 2);
      await assert.rejects(
        InventoryAlertsService.markRead(
          lowStockAlert.id, company.id, users[0]!.id, lowStockAlert.lastTriggeredAt.toISOString()
        ),
        /La alerta cambió/
      );
      assert.equal(await unreadCount(company.id), 2);
      const recurringLowStock = recurringAlerts.find(({ id }) => id === lowStockAlert.id);
      assert.ok(recurringLowStock);
      assert.equal(recurringLowStock.isRead, false);
      assert.ok(recurringLowStock.lastTriggeredAt > lowStockAlert.lastTriggeredAt);

      await db.insert(schema.products).values(
        Array.from({ length: 6 }, (_, index) => ({
          companyId: company.id,
          name: `Alert preview ${index} ${marker}`,
          sku: `alert-preview-${index}-${marker}`,
          minStock: 1,
        }))
      );
      await InventoryAlertsService.reconcile(
        company.id,
        new Date(recurringAlerts[0]!.lastTriggeredAt.getTime() + 1000)
      );
      const summary = await InventoryAlertsService.getDashboardSummary(company.id, users[0]!.id);
      const fullList = await InventoryAlertsService.list(company.id, users[0]!.id);
      const byRecency = [...fullList].sort((a, b) => (
        b.lastTriggeredAt.getTime() - a.lastTriggeredAt.getTime() || b.id.localeCompare(a.id)
      ));
      assert.equal(summary.total, 8);
      assert.equal(fullList.length, summary.total);
      assert.deepEqual(
        summary.alerts.map((alert) => alert.id),
        byRecency.slice(0, 5).map((alert) => alert.id)
      );
      assert.ok(summary.alerts.every((alert) => alert.productName.startsWith("Alert preview")));
      const emptyProduct = stockSearchParamsCache.parse({ stockProductId: summary.alerts[0]!.productId });
      assert.deepEqual(await StocksService.getAll(emptyProduct, company.id), { data: [], pageCount: 0 });
      const otherSummary = await InventoryAlertsService.getDashboardSummary(otherCompany.id, users[0]!.id);
      assert.equal(otherSummary.total, 1);
      assert.equal(otherSummary.alerts[0]?.productId, otherProduct.id);

      await t.test("pages active alerts and filters unread alerts before paginating", async () => {
        await db.insert(schema.products).values(
          Array.from({ length: 17 }, (_, index) => ({
            companyId: company.id,
            name: `Paged alert ${index} ${marker}`,
            sku: `alert-page-${index}-${marker}`,
            minStock: 1,
          }))
        );
        const pageFor = (page: number, unreadOnly = false, userId = users[0]!.id) =>
          InventoryAlertsService.listPage(company.id, userId, { page, unreadOnly });
        const first = await pageFor(1);
        const last = await pageFor(2);
        assert.deepEqual([first.page, last.page, first.pageCount], [1, 2, 2]);
        assert.deepEqual([first.alerts.length, last.alerts.length, last.unreadCount, last.unreadOfType], [20, 5, 25, 25]);
        const allIds = (await InventoryAlertsService.list(company.id, users[0]!.id))
          .sort((a, b) => b.lastTriggeredAt.getTime() - a.lastTriggeredAt.getTime() || b.id.localeCompare(a.id))
          .map(({ id }) => id);
        assert.deepEqual([...first.alerts, ...last.alerts].map(({ id }) => id), allIds);

        const byType = (type: "stock_low" | "lot_expiring" | "lot_expired", page: number, userId = users[0]!.id) =>
          InventoryAlertsService.listPage(company.id, userId, { page, type, unreadOnly: true });
        const lowStock = await byType("stock_low", 2);
        assert.deepEqual([lowStock.page, lowStock.pageCount, lowStock.unreadOfType, lowStock.unreadCount], [2, 2, 24, 25]);
        const stockIds = [...first.alerts, ...last.alerts].filter(({ type }) => type === "stock_low").map(({ id }) => id);
        assert.deepEqual(lowStock.alerts.map(({ id }) => id), stockIds.slice(20));
        const expiring = await byType("lot_expiring", 99);
        assert.deepEqual([expiring.page, expiring.pageCount, expiring.unreadOfType, expiring.unreadCount], [1, 1, 1, 25]);
        assert.deepEqual(expiring.alerts.map(({ lotId }) => lotId), [expiringLot.id]);
        assert.deepEqual(await byType("lot_expired", 99), {
          alerts: [], page: 1, pageCount: 1, unreadCount: 25, unreadOfType: 0,
        });

        const [firstAlert] = first.alerts;
        assert.ok(firstAlert);
        await InventoryAlertsService.markRead(firstAlert.id, company.id, users[0]!.id, firstAlert.lastTriggeredAt.toISOString());
        const unreadLast = await pageFor(2, true);
        assert.equal(unreadLast.unreadCount, 24);
        assert.deepEqual(unreadLast.alerts.map(({ id }) => id), allIds.slice(21));
        for (const { id, lastTriggeredAt } of unreadLast.alerts) {
          await InventoryAlertsService.markRead(id, company.id, users[0]!.id, lastTriggeredAt.toISOString());
        }
        const onlyPage = await pageFor(2, true);
        assert.deepEqual([onlyPage.page, onlyPage.pageCount, onlyPage.unreadCount], [1, 1, 20]);
        assert.deepEqual(onlyPage.alerts.map(({ id }) => id), allIds.slice(1, 21));

        await InventoryAlertsService.markAllRead(company.id, users[0]!.id);
        assert.deepEqual(await pageFor(2, true), {
          alerts: [], page: 1, pageCount: 1, unreadCount: 0, unreadOfType: 0,
        });
        assert.equal((await pageFor(1, true, users[1]!.id)).unreadCount, 25);
        assert.equal(await unreadCount(otherCompany.id), otherTenantAlerts.length);
        const lastReadPage = await pageFor(Number.MAX_SAFE_INTEGER);
        assert.deepEqual([lastReadPage.page, lastReadPage.unreadCount], [2, 0]);
        assert.ok(lastReadPage.alerts.every(({ isRead }) => isRead));

        for (let attempt = 0; attempt < 2; attempt++) {
          await InventoryAlertsService.markRead(
            recurringLowStock.id, company.id, users[1]!.id, recurringLowStock.lastTriggeredAt.toISOString()
          );
        }
        assert.equal(await unreadCount(company.id, users[1]!.id), 24);
        const [expiryAlert] = expiring.alerts;
        assert.ok(expiryAlert);
        await InventoryAlertsService.markRead(expiryAlert.id, company.id, users[1]!.id, expiryAlert.lastTriggeredAt.toISOString());
        assert.deepEqual(await byType("lot_expiring", 1, users[1]!.id), {
          alerts: [], page: 1, pageCount: 1, unreadCount: 23, unreadOfType: 0,
        });
      });

      await t.test("marking all includes newly active conditions and excludes newly resolved ones", async () => {
        const [outgoing, incoming] = await db.insert(schema.products).values([
          { companyId: company.id, name: "Outgoing notice", sku: `outgoing-${marker}`, minStock: 1 },
          { companyId: company.id, name: "Incoming notice", sku: `incoming-${marker}`, minStock: 0 },
        ]).returning();
        assert.ok(outgoing && incoming);
        const readerId = users[1]!.id;
        const visible = await InventoryAlertsService.list(company.id, readerId);
        const outgoingAlert = visible.find(({ productId }) => productId === outgoing.id);
        assert.ok(outgoingAlert && !outgoingAlert.isRead);
        assert.ok(visible.every(({ productId }) => productId !== incoming.id));

        await db.update(schema.products).set({ minStock: 0 }).where(eq(schema.products.id, outgoing.id));
        await db.update(schema.products).set({ minStock: 1 }).where(eq(schema.products.id, incoming.id));
        await InventoryAlertsService.markAllRead(company.id, readerId);

        const updated = await InventoryAlertsService.list(company.id, readerId);
        assert.equal(updated.find(({ productId }) => productId === incoming.id)?.isRead, true);
        assert.equal(await unreadCount(company.id, readerId), 0);
        assert.equal(await unreadCount(company.id), 1, "the other user still has the new notice unread");
        assert.equal(await unreadCount(otherCompany.id), otherTenantAlerts.length);
        assert.deepEqual(
          await db.select({ id: schema.inventoryAlertReads.id }).from(schema.inventoryAlertReads)
            .where(eq(schema.inventoryAlertReads.alertId, outgoingAlert.id)),
          [],
          "the collective action did not mark the resolved notice"
        );
      });

      await t.test("the unread count alone reconciles a resolved and recurring stock condition", async () => {
        const readerId = users[1]!.id;
        const conditions = () => db.select({
          active: schema.inventoryAlerts.isActive,
          triggeredAt: schema.inventoryAlerts.lastTriggeredAt,
        }).from(schema.inventoryAlerts).where(eq(schema.inventoryAlerts.id, lowStockAlert.id));
        const [previous] = await conditions();
        assert.ok(previous?.active);
        assert.equal(await unreadCount(company.id, readerId), 0);

        await db.update(schema.stock).set({ quantity: 4 }).where(eq(schema.stock.id, stockRows[0]!.id));
        assert.equal(await unreadCount(company.id, readerId), 0);
        assert.deepEqual(await conditions(), [{ ...previous, active: false }]);

        await db.update(schema.stock).set({ quantity: 3 }).where(eq(schema.stock.id, stockRows[0]!.id));
        assert.equal(await unreadCount(company.id, readerId), 1);
        const [reactivated] = await conditions();
        assert.ok(reactivated?.active && reactivated.triggeredAt > previous.triggeredAt);
        assert.equal(await unreadCount(company.id), 2);
        assert.equal(await unreadCount(otherCompany.id), otherTenantAlerts.length);
        assert.deepEqual(await conditions(), [reactivated]);
      });

      const readerId = users[1]!.id;
      async function addNotice(sku: string) {
        const [source] = await db.insert(schema.products).values({
          companyId: company!.id, name: sku, sku: `${sku}-${marker}`, minStock: 1,
        }).returning({ id: schema.products.id });
        assert.ok(source);
        const notice = (await InventoryAlertsService.list(company!.id, readerId)).find(({ productId }) => productId === source.id);
        assert.ok(notice && !notice.isRead);
        return { source, notice };
      }

      type AlertTestTransaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

      async function deleteWhileSaving(
        remove: (tx: AlertTestTransaction) => Promise<{ id: string }[]>,
        save: () => Promise<void>
      ) {
        let saving: Promise<unknown> | undefined;
        await db.transaction(async (tx) => {
          const { rows: [backend] } = await tx.execute<{ pid: number }>(sql`select pg_backend_pid() as pid`);
          assert.ok(backend);
          const deleted = await remove(tx);
          assert.equal(deleted.length, 1);

          saving = save().then(() => null, (error: unknown) => error);
          const deadline = Date.now() + 5_000;
          for (;;) {
            const { rows: [waiting] } = await client.query<{ blocked: boolean }>(`
              select exists (select 1 from pg_stat_activity
                where datname = current_database() and $1::integer = any(pg_blocking_pids(pid))) as blocked
            `, [backend.pid]);
            if (waiting?.blocked) break;
            assert.ok(Date.now() < deadline, "expected the read to wait for the competing deletion");
            await wait(20);
          }
        });
        assert.ok(saving);
        return saving;
      }

      const removeProduct = (id: string) => (tx: AlertTestTransaction) =>
        tx.delete(schema.products).where(eq(schema.products.id, id)).returning({ id: schema.products.id });

      await t.test("concurrent deletion of an observed product preserves the other new alert", async () => {
        const [removed, retained] = await db.insert(schema.products).values(
          ["removed-product", "retained-product"].map((name) => ({
            companyId: company.id, name, sku: `${name}-${marker}`, minStock: 1,
          }))
        ).returning({ id: schema.products.id });
        assert.ok(removed && retained);
        const outcome = await deleteWhileSaving(removeProduct(removed.id), () => InventoryAlertsService.reconcile(company.id));
        assert.equal(outcome, null, String(outcome));
        const rows = await db.select({ productId: schema.inventoryAlerts.productId }).from(schema.inventoryAlerts)
          .where(inArray(schema.inventoryAlerts.productId, [removed.id, retained.id]));
        assert.deepEqual(rows, [{ productId: retained.id }]);
      });

      await t.test("concurrent deletion of an observed lot preserves the other new alert", async () => {
        const [removed, retained] = await db.insert(schema.lots).values(
          ["removed-lot", "retained-lot"].map((lotNumber) => ({
            companyId: company.id, productId: product.id, variantId: variant.id,
            warehouseId: warehouseA.id, lotNumber, currentQuantity: 1, initialQuantity: 1,
            expirationDate: new Date(Date.now() - 86_400_000),
          }))
        ).returning({ id: schema.lots.id });
        assert.ok(removed && retained);
        const outcome = await deleteWhileSaving(
          (tx) => tx.delete(schema.lots).where(eq(schema.lots.id, removed.id)).returning({ id: schema.lots.id }),
          () => InventoryAlertsService.reconcile(company.id)
        );
        assert.equal(outcome, null, String(outcome));
        const rows = await db.select({ lotId: schema.inventoryAlerts.lotId }).from(schema.inventoryAlerts)
          .where(inArray(schema.inventoryAlerts.lotId, [removed.id, retained.id]));
        assert.deepEqual(rows, [{ lotId: retained.id }]);
      });

      await t.test("an unavailable alert reports a conflict before or during an individual read", async () => {
        const earlier = await addNotice("deleted-before-read");
        const read = ({ notice }: typeof earlier) => InventoryAlertsService.markRead(
          notice.id, company.id, readerId, notice.lastTriggeredAt.toISOString()
        );
        await db.delete(schema.products).where(eq(schema.products.id, earlier.source.id));
        await assert.rejects(read(earlier), ConflictError);

        const concurrent = await addNotice("deleted-during-read");
        const outcome = await deleteWhileSaving(removeProduct(concurrent.source.id), () => read(concurrent));
        assert.ok(outcome instanceof ConflictError, String(outcome));
        const rows = await db.select({ id: schema.inventoryAlertReads.id }).from(schema.inventoryAlertReads)
          .where(inArray(schema.inventoryAlertReads.alertId, [earlier.notice.id, concurrent.notice.id]));
        assert.deepEqual(rows, []);
      });

      await t.test("a competing deletion leaves the other alerts readable in the collective action", async () => {
        const concurrent = await addNotice("deleted-during-bulk-read");
        const retained = await addNotice("retained-during-bulk-read");
        const outcome = await deleteWhileSaving(removeProduct(concurrent.source.id), () => InventoryAlertsService.markAllRead(company.id, readerId));
        assert.equal(outcome, null, String(outcome));
        const reads = await db.select({ alertId: schema.inventoryAlertReads.alertId }).from(schema.inventoryAlertReads)
          .where(and(
            inArray(schema.inventoryAlertReads.alertId, [concurrent.notice.id, retained.notice.id]),
            eq(schema.inventoryAlertReads.userId, readerId)
          ));
        assert.deepEqual(reads, [{ alertId: retained.notice.id }]);
        assert.equal(await unreadCount(company.id, readerId), 0);
        assert.equal(await unreadCount(otherCompany.id), otherTenantAlerts.length);
      });
    } finally {
      await integrationDb?.$client.end();
      await client.end();
    }
  }
);
