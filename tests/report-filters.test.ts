import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { copyFile, cp, mkdtemp, rm, symlink } from "node:fs/promises";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test from "node:test";
import { setTimeout as delay } from "node:timers/promises";

import { and, eq, inArray } from "drizzle-orm";
import type { PoolClient } from "pg";

import { MovementType } from "../src/core/constants";
import { reportColumns } from "../src/models/reports/columns";
import {
  parseReportFilters,
  reportFiltersSchema,
} from "../src/models/reports/schemas";

test("report page and export use the first repeated value consistently", () => {
  const query = new URLSearchParams([
    ["report", "stock"],
    ["report", "movements"],
    ["productId", "00000000-0000-4000-8000-000000000001"],
    ["productId", "00000000-0000-4000-8000-000000000002"],
  ]);
  const fromRoute = parseReportFilters(query);
  const fromPage = parseReportFilters({
    report: ["stock", "movements"],
    productId: [
      "00000000-0000-4000-8000-000000000001",
      "00000000-0000-4000-8000-000000000002",
    ],
  });

  assert.deepEqual(fromRoute, fromPage);
  assert.equal(fromRoute.success && fromRoute.data.report, "stock");
  assert.equal(
    fromRoute.success && fromRoute.data.productId,
    "00000000-0000-4000-8000-000000000001"
  );
});

test("report filters accept only supported reports and valid UUID references", () => {
  assert.equal(reportFiltersSchema.parse({}).report, "stock");
  assert.equal(
    reportFiltersSchema.safeParse({ report: "value" }).success,
    false
  );
  assert.equal(
    reportFiltersSchema.safeParse({ productId: "not-a-uuid" }).success,
    false
  );
});

test("report date range is inclusive by date and rejects reversed bounds", () => {
  assert.equal(
    reportFiltersSchema.safeParse({
      report: "movements",
      from: "2026-11-01",
      to: "2026-11-02",
    }).success,
    true
  );
  assert.equal(
    reportFiltersSchema.safeParse({
      report: "movements",
      from: "2026-11-02",
      to: "2026-11-01",
    }).success,
    false
  );
});

test("the optional movement type applies only to movement reports", () => {
  const report = parseReportFilters(new URLSearchParams("report=movements&movementType=exit"));
  assert.equal(report.success && report.data.movementType, MovementType.EXIT);
  assert.equal(reportFiltersSchema.safeParse({ report: "stock", movementType: "exit" }).success, false);
  assert.equal(reportFiltersSchema.safeParse({ report: "movements", movementType: "other" }).success, false);
  assert.equal(reportFiltersSchema.safeParse({ report: "stock", movementType: "" }).success, true);
});

test("the physical balance filter applies only to reports of stock positions", () => {
  const fromUrl = parseReportFilters(new URLSearchParams("report=warehouse&positiveStock=true"));
  assert.equal(fromUrl.success && fromUrl.data.positiveStock, "true");
  assert.equal(reportFiltersSchema.safeParse({ report: "stock", positiveStock: "true" }).success, true);
  assert.equal(reportFiltersSchema.safeParse({ report: "movements", positiveStock: "true" }).success, false);
  assert.equal(reportFiltersSchema.safeParse({ report: "warehouse", positiveStock: "typo" }).success, false);
  assert.equal(reportFiltersSchema.parse({ report: "warehouse", positiveStock: "" }).positiveStock, undefined);
});

test("low-stock threshold is global, not warehouse-filtered", () => {
  assert.equal(
    reportFiltersSchema.safeParse({
      report: "low-stock",
      warehouseId: randomUUID(),
    }).success,
    false
  );
});

const databaseUrl = process.env.TEST_DATABASE_URL;

test(
  "report queries and HTTP page/export enforce tenant-scoped filters",
  {
    skip: !databaseUrl
      ? "Set TEST_DATABASE_URL to a disposable loopback tenant_test PostgreSQL database"
      : false,
  },
  async () => {
    const target = new URL(databaseUrl!);
    assert.ok(["127.0.0.1", "localhost", "::1"].includes(target.hostname));
    assert.equal(target.pathname, "/tenant_test");
    assert.equal(process.env.INTEGRATION_ALLOW_SCHEMA_RESET, "1");
    Object.assign(process.env, {
      NODE_ENV: "test",
      DATABASE_URL: databaseUrl,
      JWT_SECRET: "report-integration-test-secret",
      COOKIE_SECURE: "false",
      NEXT_PUBLIC_API_URL: "http://localhost:3000",
    });
    const { Client } = await import("pg");
    const client = new Client({ connectionString: databaseUrl });
    await client.connect();
    let integrationDb: { $client: { end: () => Promise<void> } } | undefined;
    try {
      const tables = await client.query(
        "select table_name from information_schema.tables where table_schema = 'public' and table_type = 'BASE TABLE'"
      );
      if (tables.rowCount === 0) {
        const ddl = execFileSync(
          "./node_modules/.bin/drizzle-kit",
          [
            "export",
            "--dialect",
            "postgresql",
            "--schema",
            "./src/server/db/schema.ts",
          ],
          {
            encoding: "utf8",
            env: { ...process.env, DATABASE_URL: databaseUrl },
          }
        );
        await client.query(ddl);
      } else {
        assert.ok(
          tables.rows.some(
            (row: { table_name: string }) => row.table_name === "stock"
          )
        );
      }
      const [
        { db },
        schema,
        { getReportFilterOptions, getReportPage, getReportRows, hasAvailableReportReferences },
        { getDashboardMetrics },
        { buildCSV },
        movementConstants,
      ] = await Promise.all([
        import("../src/server/db"),
        import("../src/server/db/schema"),
        import("../src/models/reports/queries"),
        import("../src/models/dashboard/queries"),
        import("../src/lib/export"),
        import("../src/core/constants"),
      ]);
      integrationDb = db;
      const marker = randomUUID();
      const [a, b] = await db
        .insert(schema.companies)
        .values([
          { name: `report-a ${marker}`, country: "PE" },
          { name: `report-b ${marker}`, country: "PE" },
        ])
        .returning();
      assert.ok(a && b);

      async function deleteProductBeforeReadingRows<T>(read: (productId: string) => Promise<T>) {
        const [product] = await db.insert(schema.products).values({
          companyId: a!.id, name: "Referencia concurrente", sku: randomUUID(), minStock: 3,
        }).returning({ id: schema.products.id });
        assert.ok(product);

        let deleted = false;
        const intercepted = new Map<PoolClient, PoolClient["query"]>();
        // Remove the filter on another connection after its lookup and before the report query.
        const beforeReportQuery = (connection: PoolClient) => {
          if (intercepted.has(connection)) return;
          const query = connection.query;
          intercepted.set(connection, query);
          connection.query = ((...args: unknown[]) => {
            const [statement] = args;
            const execute = () => Reflect.apply(query, connection, args);
            if (deleted || !statement || typeof statement !== "object" || !("text" in statement) ||
              typeof statement.text !== "string" || !statement.text.includes('from "products" left join') ||
              !statement.text.includes(" having ")) {
              return execute();
            }
            return client.query("delete from products where id = $1 and company_id = $2", [product.id, a!.id])
              .then(({ rowCount }) => {
                assert.equal(rowCount, 1);
                deleted = true;
                return execute();
              });
          }) as typeof query;
        };
        db.$client.on("acquire", beforeReportQuery);
        try {
          const result = await read(product.id);
          assert.ok(deleted, "The product must be removed before the report reads its rows");
          return { result, productId: product.id };
        } finally {
          db.$client.off("acquire", beforeReportQuery);
          for (const [connection, query] of intercepted) connection.query = query;
        }
      }

      const exportDuringDeletion = await deleteProductBeforeReadingRows((productId) =>
        getReportRows(a.id, { report: "low-stock", productId })
      );
      assert.equal(exportDuringDeletion.result.referencesAvailable, true);
      assert.deepEqual(exportDuringDeletion.result.rows.map(({ productId }) => productId), [exportDuringDeletion.productId]);
      const exportAfterDeletion = await getReportRows(a.id, { report: "low-stock", productId: exportDuringDeletion.productId });
      assert.equal(exportAfterDeletion.referencesAvailable, false);
      assert.deepEqual(exportAfterDeletion.rows, []);

      const pageDuringDeletion = await deleteProductBeforeReadingRows((productId) =>
        getReportPage(a.id, { report: "low-stock", productId }, 1)
      );
      assert.equal(pageDuringDeletion.result.options.product?.id, pageDuringDeletion.productId);
      assert.deepEqual(pageDuringDeletion.result.result?.rows.map(({ productId }) => productId), [pageDuringDeletion.productId]);
      const pageAfterDeletion = await getReportPage(a.id, { report: "low-stock", productId: pageDuringDeletion.productId }, 1);
      assert.equal(pageAfterDeletion.options.product, undefined);
      assert.equal(pageAfterDeletion.unavailableField, "productId");
      assert.equal(pageAfterDeletion.result, null);

      const [category] = await db
        .insert(schema.categories)
        .values({ companyId: a.id, name: `category ${marker}` })
        .returning();
      const [productA, productB, inactiveProduct] = await db
        .insert(schema.products)
        .values([
          {
            companyId: a.id,
            name: `low ${marker}`,
            sku: `low-${marker}`,
            categoryId: category!.id,
            minStock: 5,
            hasLots: true,
          },
          {
            companyId: b.id,
            name: `foreign ${marker}`,
            sku: `foreign-${marker}`,
            minStock: 10,
          },
          {
            companyId: a.id,
            name: `inactive ${marker}`,
            sku: `inactive-${marker}`,
            minStock: 5,
            isActive: false,
          },
        ])
        .returning();
      assert.ok(inactiveProduct);
      const [variantA, variantB] = await db
        .insert(schema.productVariants)
        .values([
          {
            companyId: a.id,
            productId: productA!.id,
            name: `variant-a ${marker}`,
            sku: `va-${marker}`,
          },
          {
            companyId: b.id,
            productId: productB!.id,
            name: `variant-b ${marker}`,
            sku: `vb-${marker}`,
          },
        ])
        .returning();
      const [warehouseA, warehouseOther, warehouseB] = await db
        .insert(schema.warehouses)
        .values([
          { companyId: a.id, name: `warehouse-a ${marker}` },
          { companyId: a.id, name: `warehouse-other ${marker}` },
          { companyId: b.id, name: `warehouse-b ${marker}` },
        ])
        .returning();
      const [inactiveWarehouse] = await db.insert(schema.warehouses).values({
        companyId: a.id,
        name: `inactive warehouse ${marker}`,
        isActive: false,
      }).returning();
      assert.ok(
        variantA && variantB && warehouseA && warehouseOther && warehouseB && inactiveWarehouse
      );
      const filterOptions = await getReportFilterOptions(a.id);
      assert.equal(filterOptions.product, undefined);
      assert.ok(filterOptions.warehouses.some(({ id }) => id === warehouseA.id));
      assert.equal(filterOptions.warehouses.some(({ id }) => id === warehouseB.id), false);
      const localSelection = await getReportFilterOptions(a.id, inactiveProduct.id);
      assert.equal(localSelection.product?.id, inactiveProduct.id);
      assert.equal(localSelection.product?.isActive, false);
      assert.equal((await getReportFilterOptions(a.id, productB!.id)).product, undefined);
      const unavailable = randomUUID();
      for (const [reference, localId, foreignId] of [
        ["productId", productA!.id, productB!.id],
        ["warehouseId", warehouseA.id, warehouseB.id],
      ] as const) {
        const accepted = await hasAvailableReportReferences(a.id, {
          report: "stock",
          [reference]: localId,
        });
        const foreignRejected = await hasAvailableReportReferences(a.id, {
          report: "stock",
          [reference]: foreignId,
        });
        const nonexistentRejected = await hasAvailableReportReferences(a.id, {
          report: "stock",
          [reference]: unavailable,
        });
        assert.equal(accepted, true);
        assert.equal(foreignRejected, false);
        assert.equal(nonexistentRejected, false);
        assert.equal(foreignRejected, nonexistentRejected);
      }
      const [stockA, stockOther] = await db.insert(schema.stock).values([
        {
          companyId: a.id,
          productId: productA!.id,
          variantId: variantA.id,
          warehouseId: warehouseA.id,
          quantity: 2,
          reservedQuantity: 1,
        },
        {
          companyId: a.id,
          productId: productA!.id,
          variantId: variantA.id,
          warehouseId: warehouseOther.id,
          quantity: 1,
        },
        {
          companyId: b.id,
          productId: productB!.id,
          variantId: variantB.id,
          warehouseId: warehouseB.id,
          quantity: 1,
        },
      ]).returning({ id: schema.stock.id });
      assert.ok(stockA && stockOther);
      await db.insert(schema.lots).values([
        {
          companyId: a.id,
          productId: productA!.id,
          variantId: variantA.id,
          warehouseId: warehouseA.id,
          lotNumber: `current-${marker}`,
          initialQuantity: 2,
          currentQuantity: 2,
        },
        {
          companyId: a.id,
          productId: productA!.id,
          variantId: variantA.id,
          warehouseId: warehouseOther.id,
          lotNumber: `expired-${marker}`,
          expirationDate: new Date("2000-01-01T00:00:00Z"),
          initialQuantity: 1,
          currentQuantity: 1,
        },
      ]);
      const base = { productId: productA!.id };
      const stockResult = await getReportRows(a.id, {
        report: "stock",
        ...base,
      });
      const stockRows = stockResult.rows;
      assert.deepEqual(stockRows.map((row) => row.quantity).sort(), [1, 2]);
      assert.deepEqual(stockRows.map((row) => row.stockId), [stockA.id, stockOther.id]);
      assert.deepEqual(stockRows.map((row) => row.variantSku), [variantA.sku, variantA.sku]);
      assert.equal(stockResult.truncated, false);
      assert.deepEqual(
        await getDashboardMetrics(a.id, {
          products: true,
          warehouses: true,
          lowStock: true,
          stockByWarehouse: true,
          valuation: true,
        }),
        {
          products: 2,
          warehouses: 3,
          lowStock: 1,
          activity: undefined,
          stockByWarehouse: [
            { warehouseId: warehouseA.id, warehouse: warehouseA.name, variants: 1 },
            { warehouseId: warehouseOther.id, warehouse: warehouseOther.name, variants: 1 },
          ],
          valuationCents: undefined,
          valuationComplete: false,
          valuationIssues: { invalidPositions: false, costOrHistory: true },
        }
      );
      assert.deepEqual(
        await getDashboardMetrics(b.id, {
          products: true,
          warehouses: true,
          lowStock: true,
        }),
        {
          products: 1,
          warehouses: 1,
          lowStock: 1,
          activity: undefined,
          stockByWarehouse: undefined,
          valuationCents: undefined,
          valuationComplete: false,
          valuationIssues: undefined,
        }
      );
      assert.deepEqual(
        await getDashboardMetrics(a.id, {
          products: false,
          warehouses: false,
          lowStock: false,
        }),
        {
          products: undefined,
          warehouses: undefined,
          lowStock: undefined,
          activity: undefined,
          stockByWarehouse: undefined,
          valuationCents: undefined,
          valuationComplete: false,
          valuationIssues: undefined,
        }
      );
      const warehouseRows = (await getReportRows(a.id, { report: "warehouse" }))
        .rows;
      assert.equal(warehouseRows.length, 2);
      assert.deepEqual(warehouseRows.map((row) => row.quantity).sort(), [1, 2]);
      assert.ok(warehouseRows.every((row) => !("available" in row)));
      assert.ok(warehouseRows.every((row) => row.variantSku === variantA.sku));
      const categoryRows = (await getReportRows(a.id, { report: "category" })).rows;
      assert.deepEqual(categoryRows.map(({ quantity, variantSku }) => ({ quantity, variantSku })), [
        { quantity: 3, variantSku: variantA.sku },
      ]);
      const [zeroVariant] = await db.insert(schema.productVariants).values({
        companyId: a.id, productId: productA!.id, name: "Zero", sku: `zero-${marker}`,
      }).returning();
      assert.ok(zeroVariant);
      const stockFixtures = await db.insert(schema.stock).values([
        { companyId: a.id, productId: productA!.id, variantId: zeroVariant.id, warehouseId: warehouseA.id, quantity: 0 },
        { companyId: a.id, productId: inactiveProduct.id, variantId: variantA.id, warehouseId: inactiveWarehouse.id, quantity: 5 },
      ]).returning({ id: schema.stock.id });
      const counts = (await getDashboardMetrics(a.id, {
        products: false, warehouses: false, lowStock: false, stockByWarehouse: true,
      })).stockByWarehouse;
      assert.deepEqual(counts, [
        { warehouseId: warehouseA.id, warehouse: warehouseA.name, variants: 1 },
        { warehouseId: warehouseOther.id, warehouse: warehouseOther.name, variants: 1 },
      ]);
      for (const { warehouseId, variants } of counts) {
        const report: Awaited<ReturnType<typeof getReportRows>> = await getReportRows(a.id, {
          report: "warehouse", warehouseId, positiveStock: "true",
        });
        const { rows } = report;
        assert.equal(rows.length, variants);
        assert.deepEqual(rows.map(({ variantSku }) => variantSku), [variantA.sku]);
      }
      const allBalances = await getReportRows(a.id, { report: "warehouse", warehouseId: warehouseA.id });
      assert.deepEqual(allBalances.rows.map(({ quantity }) => quantity).sort(), [0, 2]);
      const physicalBalances = await getReportRows(a.id, { report: "stock", warehouseId: warehouseOther.id, positiveStock: "true" });
      assert.deepEqual(physicalBalances.rows.map(({ quantity, available }) => [quantity, available]), [[1, 0]]);
      await db.delete(schema.stock).where(inArray(schema.stock.id, stockFixtures.map(({ id }) => id)));
      await db.delete(schema.productVariants).where(eq(schema.productVariants.id, zeroVariant.id));

      const [variantOfAnotherProduct] = await db.insert(schema.productVariants).values({
        companyId: a.id, productId: inactiveProduct.id, name: "Inactive product variant", sku: `wrong-product-${marker}`,
      }).returning();
      assert.ok(variantOfAnotherProduct);
      const legacyPositions = await db.insert(schema.stock).values([
        { companyId: a.id, productId: productA!.id, variantId: variantB.id, warehouseId: warehouseA.id, quantity: 10 },
        { companyId: a.id, productId: productA!.id, variantId: variantOfAnotherProduct.id, warehouseId: warehouseA.id, quantity: 20 },
        { companyId: a.id, productId: productA!.id, variantId: variantA.id, warehouseId: warehouseB.id, quantity: 30 },
      ]).returning({ id: schema.stock.id });
      await db.update(schema.warehouses).set({ isActive: false }).where(eq(schema.warehouses.id, warehouseOther.id));
      await db.update(schema.productVariants).set({ isActive: false }).where(eq(schema.productVariants.id, variantA.id));
      try {
        const [{ StocksService }, { stockSearchParamsCache }] = await Promise.all([
          import("../src/models/stocks/mvc/service"),
          import("../src/models/stocks/schemas"),
        ]);
        const filters = { report: "low-stock", productId: productA!.id } as const;
        const [summary, page, exported, balance] = await Promise.all([
          getDashboardMetrics(a.id, { products: false, warehouses: false, lowStock: true }),
          getReportPage(a.id, filters, 1),
          getReportRows(a.id, filters),
          StocksService.getProductBalance(productA!.id, a.id),
        ]);
        assert.equal(balance.quantity, 3, "physical stock includes reserved and expired units");
        assert.equal(summary.lowStock, 1, "unrelated positions must not cover the product minimum");
        assert.deepEqual(page.result?.rows.map(({ quantity }) => quantity), [balance.quantity]);
        assert.deepEqual(exported.rows, page.result?.rows);

        for (const filterFlag of [undefined, "advancedFilters", "commandFilters"]) {
          const selected = stockSearchParamsCache.parse({ stockProductId: productA!.id, filterFlag, perPage: "1" });
          const pages: Awaited<ReturnType<typeof StocksService.getAll>>[] = await Promise.all([
            StocksService.getAll(selected, a.id),
            StocksService.getAll({ ...selected, page: 2 }, a.id),
          ]);
          assert.deepEqual(pages.map(({ pageCount }) => pageCount), [2, 2]);
          assert.deepEqual(pages.flatMap(({ data }) => data.map(({ id }) => id)).sort(), [stockA.id, stockOther.id].sort());
        }
      } finally {
        await db.delete(schema.stock).where(inArray(schema.stock.id, legacyPositions.map(({ id }) => id)));
        await db.delete(schema.productVariants).where(eq(schema.productVariants.id, variantOfAnotherProduct.id));
        await db.update(schema.warehouses).set({ isActive: true }).where(eq(schema.warehouses.id, warehouseOther.id));
        await db.update(schema.productVariants).set({ isActive: true }).where(eq(schema.productVariants.id, variantA.id));
      }

      const lowStockRows = (await getReportRows(a.id, { report: "low-stock" })).rows;
      assert.deepEqual(
        lowStockRows,
        [
          {
            productId: productA!.id,
            product: productA!.name,
            sku: productA!.sku,
            minStock: 5,
            quantity: 3,
          },
        ]
      );
      assert.deepEqual(
        (await getReportRows(a.id, { report: "low-stock", ...base })).rows,
        lowStockRows
      );
      assert.deepEqual(
        (await getReportRows(a.id, { report: "low-stock", productId: inactiveProduct.id })).rows,
        []
      );
      assert.deepEqual(
        (
          await getReportRows(a.id, {
            report: "stock",
            warehouseId: warehouseB.id,
          })
        ).rows,
        []
      );
      assert.deepEqual(
        (
          await getReportRows(a.id, {
            report: "stock",
            productId: productB!.id,
          })
        ).rows,
        []
      );
      const records = stockRows as Record<string, unknown>[];
      const headers = [...reportColumns.stock];
      const csv = buildCSV(
        headers,
        records.map((row) => headers.map((key) => row[key]))
      );
      assert.deepEqual(headers, [
        "warehouse",
        "product",
        "sku",
        "variant",
        "quantity",
        "reservedQuantity",
        "available",
        "variantSku",
      ]);
      assert.equal(
        csv,
        buildCSV(headers, [
          [warehouseA.name, productA!.name, productA!.sku, variantA.name, 2, 1, 1, variantA.sku],
          [
            warehouseOther.name,
            productA!.name,
            productA!.sku,
            variantA.name,
            1,
            0,
            0,
            variantA.sku,
          ],
        ])
      );
      assert.ok(csv.includes(warehouseA.name) && csv.includes(productA!.name));
      assert.ok(!csv.includes(productB!.name));

      const transferDate = new Date("2026-11-02T12:00:00.000Z");
      const [transfer] = await db
        .insert(schema.movements)
        .values({
          companyId: a.id,
          type: movementConstants.MovementType.TRANSFER,
          reason: movementConstants.MovementReason.MANUAL,
          referenceNumber: `transfer-${marker}`,
          warehouseOriginId: warehouseA.id,
          warehouseDestinationId: warehouseOther.id,
          createdAt: transferDate,
          updatedAt: transferDate,
        })
        .returning();
      assert.ok(transfer);
      const transferLotNumber = `lote-traslado-${marker}`;
      const [originLot, destinationLot] = await db.insert(schema.lots).values(
        [warehouseA.id, warehouseOther.id].map((warehouseId) => ({
          companyId: a.id, productId: productA!.id, variantId: variantA.id,
          warehouseId, lotNumber: transferLotNumber, initialQuantity: 0, currentQuantity: 0,
        }))
      ).returning();
      assert.ok(originLot && destinationLot);
      const [transferItem] = await db
        .insert(schema.movementItems)
        .values({
          companyId: a.id,
          movementId: transfer.id,
          productId: productA!.id,
          variantId: variantA.id,
          lotId: originLot.id,
          quantity: 4,
        })
        .returning();
      assert.ok(transferItem);
      await db.insert(schema.kardex).values([
        {
          companyId: a.id,
          movementId: transfer.id,
          movementItemId: transferItem.id,
          productId: productA!.id,
          variantId: variantA.id,
          warehouseId: warehouseA.id,
          lotId: originLot.id,
          type: movementConstants.MovementType.TRANSFER,
          reason: movementConstants.MovementReason.MANUAL,
          sequence: 1,
          exitQuantity: 4,
          balanceQuantity: 0,
          unitCostCents: 925,
          totalCostCents: BigInt(3700),
        },
        {
          companyId: a.id,
          movementId: transfer.id,
          movementItemId: transferItem.id,
          productId: productA!.id,
          variantId: variantA.id,
          warehouseId: warehouseOther.id,
          lotId: destinationLot.id,
          type: movementConstants.MovementType.TRANSFER,
          reason: movementConstants.MovementReason.MANUAL,
          sequence: 1,
          entryQuantity: 4,
          balanceQuantity: 4,
          unitCostCents: 925,
          totalCostCents: BigInt(3700),
        },
      ]);
      const transferDateFilter = {
        report: "movements" as const,
        from: "2026-11-02",
        to: "2026-11-02",
      };
      const transferOrigin = await getReportRows(a.id, {
        ...transferDateFilter,
        warehouseId: warehouseA.id,
      });
      assert.equal(transferOrigin.rows.length, 1);
      assert.equal(transferOrigin.rows[0]!.lotId, originLot.id);
      assert.equal(transferOrigin.rows[0]!.lotNumber, transferLotNumber);
      assert.deepEqual(
        {
          type: transferOrigin.rows[0]!.type,
          direction: transferOrigin.rows[0]!.direction,
          quantity: transferOrigin.rows[0]!.quantity,
          warehouse: transferOrigin.rows[0]!.warehouse,
          origin: transferOrigin.rows[0]!.origin,
          destination: transferOrigin.rows[0]!.destination,
        },
        {
          type: movementConstants.MovementType.TRANSFER,
          direction: "Salida",
          quantity: 4,
          warehouse: warehouseA.name,
          origin: warehouseA.name,
          destination: warehouseOther.name,
        }
      );
      const transferDestination = await getReportRows(a.id, {
        ...transferDateFilter,
        warehouseId: warehouseOther.id,
      });
      assert.equal(transferDestination.rows.length, 1);
      assert.equal(transferDestination.rows[0]!.lotId, destinationLot.id);
      assert.equal(transferDestination.rows[0]!.lotNumber, transferLotNumber);
      assert.equal(transferDestination.rows[0]!.direction, "Entrada");
      assert.equal(transferDestination.rows[0]!.warehouse, warehouseOther.name);
      assert.equal(transferDestination.rows[0]!.origin, warehouseA.name);
      assert.equal(
        transferDestination.rows[0]!.destination,
        warehouseOther.name
      );
      const [foreignLot] = await db.insert(schema.lots).values({
        companyId: b.id, productId: productA!.id, variantId: variantA.id, warehouseId: warehouseOther.id,
        lotNumber: `lote-ajeno-${marker}`, initialQuantity: 0, currentQuantity: 0,
      }).returning();
      assert.ok(foreignLot);
      const destinationKardex = and(
        eq(schema.kardex.movementId, transfer.id),
        eq(schema.kardex.warehouseId, warehouseOther.id)
      );
      for (const lotId of [originLot.id, foreignLot.id, null]) {
        await db.update(schema.kardex).set({ lotId }).where(destinationKardex);
        const report: Awaited<ReturnType<typeof getReportRows>> = await getReportRows(a.id, {
          ...transferDateFilter, warehouseId: warehouseOther.id,
        });
        assert.equal(report.rows.length, 1);
        assert.equal(report.rows[0]?.lotId, null);
        assert.equal(report.rows[0]?.lotNumber, null);
      }
      await db.update(schema.kardex).set({ lotId: destinationLot.id }).where(destinationKardex);

      const boundaryMovements = [
        ["before-start", new Date("2026-11-01T23:59:59.999Z")],
        ["at-start", new Date("2026-11-02T00:00:00.000Z")],
        ["before-end", new Date("2026-11-02T23:59:59.999Z")],
        ["at-exclusive-end", new Date("2026-11-03T00:00:00.000Z")],
      ] as const;
      const [boundaryProduct] = await db
        .insert(schema.products)
        .values({
          companyId: a.id,
          name: `date-boundary ${marker}`,
          sku: `date-boundary-${marker}`,
        })
        .returning();
      assert.ok(boundaryProduct);
      const [boundaryVariant] = await db
        .insert(schema.productVariants)
        .values({
          companyId: a.id,
          productId: boundaryProduct.id,
          name: `date-boundary ${marker}`,
          sku: `date-boundary-${marker}`,
        })
        .returning();
      assert.ok(boundaryVariant);
      for (const [
        index,
        [reference, createdAt],
      ] of boundaryMovements.entries()) {
        const isExit = reference === "before-start" || reference === "before-end";
        const type = isExit
          ? movementConstants.MovementType.EXIT
          : movementConstants.MovementType.ENTRY;
        const [movement] = await db
          .insert(schema.movements)
          .values({
            companyId: a.id,
            type,
            reason: movementConstants.MovementReason.MANUAL,
            referenceNumber: `${reference}-${marker}`,
            warehouseOriginId: isExit ? warehouseA.id : undefined,
            warehouseDestinationId: isExit ? undefined : warehouseA.id,
            createdAt,
            updatedAt: createdAt,
          })
          .returning();
        assert.ok(movement);
        const [item] = await db
          .insert(schema.movementItems)
          .values({
            companyId: a.id,
            movementId: movement.id,
            productId: boundaryProduct.id,
            variantId: boundaryVariant.id,
            quantity: reference === "at-start" ? 7 : 1,
          })
          .returning();
        assert.ok(item);
        await db.insert(schema.kardex).values({
          companyId: a.id,
          movementId: movement.id,
          movementItemId: item.id,
          productId: boundaryProduct.id,
          variantId: boundaryVariant.id,
          warehouseId: warehouseA.id,
          type,
          reason: movementConstants.MovementReason.MANUAL,
          sequence: index + 1,
          entryQuantity: isExit ? 0 : 1,
          exitQuantity: isExit ? 1 : 0,
          balanceQuantity: index,
          createdAt,
          updatedAt: createdAt,
        });
      }
      const originalTimezone = process.env.TZ;
      try {
        process.env.TZ = "America/Los_Angeles";
        const boundaryRows = await getReportRows(a.id, {
          report: "movements",
          from: "2026-11-02",
          to: "2026-11-02",
          warehouseId: warehouseA.id,
          productId: boundaryProduct.id,
        });
        assert.deepEqual(
          boundaryRows.rows.map((row) => row.reference).sort(),
          [`at-start-${marker}`, `before-end-${marker}`]
        );
        const exits = await getReportRows(a.id, {
          report: "movements", from: "2026-11-02", to: "2026-11-02", movementType: MovementType.EXIT,
        });
        assert.deepEqual(exits.rows.map(({ reference, quantity }) => [reference, quantity]), [[`before-end-${marker}`, 1]]);

        const visible = {
          products: false,
          warehouses: false,
          lowStock: false,
          movementActivity: true,
        };
        const now = new Date("2026-11-02T03:00:00.000Z");
        const [local, otherCompany] = await Promise.all([
          getDashboardMetrics(a.id, visible, now),
          getDashboardMetrics(b.id, visible, now),
        ]);
        assert.deepEqual(local.activity, [
          { day: "2026-10-27", entry: 0, exit: 0 },
          { day: "2026-10-28", entry: 0, exit: 0 },
          { day: "2026-10-29", entry: 0, exit: 0 },
          { day: "2026-10-30", entry: 0, exit: 0 },
          { day: "2026-10-31", entry: 0, exit: 0 },
          { day: "2026-11-01", entry: 0, exit: 1 },
          { day: "2026-11-02", entry: 1, exit: 1 },
        ]);
        assert.deepEqual(
          otherCompany.activity,
          local.activity.map(({ day }) => ({ day, entry: 0, exit: 0 }))
        );
      } finally {
        if (originalTimezone === undefined) delete process.env.TZ;
        else process.env.TZ = originalTimezone;
      }
      const movementHeaders = [...reportColumns.movements];
      assert.deepEqual(movementHeaders, [
        "date",
        "type",
        "reason",
        "reference",
        "product",
        "sku",
        "variant",
        "warehouse",
        "direction",
        "quantity",
        "origin",
        "destination",
        "variantSku",
        "lotNumber",
      ]);
      const expectedTransferCsv = buildCSV(movementHeaders, [
        [
          transferDate,
          movementConstants.MovementType.TRANSFER,
          movementConstants.MovementReason.MANUAL,
          `transfer-${marker}`,
          productA!.name,
          productA!.sku,
          variantA.name,
          warehouseOther.name,
          "Entrada",
          4,
          warehouseA.name,
          warehouseOther.name,
          variantA.sku,
          transferLotNumber,
        ],
      ]);
      const transferRecord = transferDestination.rows[0] as Record<
        string,
        unknown
      >;
      assert.equal(transferRecord.movementId, transfer.id);
      assert.equal(
        buildCSV(movementHeaders, [
          movementHeaders.map((key) => transferRecord[key]),
        ]),
        expectedTransferCsv
      );
      assert.deepEqual(
        (
          await getReportRows(a.id, {
            ...transferDateFilter,
            warehouseId: warehouseB.id,
          })
        ).rows,
        []
      );

      for (const [reference, createdAt, count] of [
        [`cap-1000-${marker}`, new Date("2026-11-03T12:00:00Z"), 1000],
        [`cap-1001-${marker}`, new Date("2026-11-04T12:00:00Z"), 1001],
      ] as const) {
        const [movement] = await db
          .insert(schema.movements)
          .values({
            companyId: a.id,
            type: movementConstants.MovementType.ENTRY,
            reason: movementConstants.MovementReason.MANUAL,
            referenceNumber: reference,
            warehouseDestinationId: warehouseA.id,
            createdAt,
            updatedAt: createdAt,
          })
          .returning();
        assert.ok(movement);
        const [item] = await db
          .insert(schema.movementItems)
          .values({
            companyId: a.id,
            movementId: movement.id,
            productId: productA!.id,
            variantId: variantA.id,
            quantity: (count * (count + 1)) / 2,
          })
          .returning();
        assert.ok(item);
        const entries = Array.from({ length: count }, (_, index) => ({
          companyId: a.id,
          movementId: movement.id,
          movementItemId: item.id,
          productId: productA!.id,
          variantId: variantA.id,
          warehouseId: warehouseA.id,
          type: movementConstants.MovementType.ENTRY,
          reason: movementConstants.MovementReason.MANUAL,
          sequence: index + (reference.startsWith("cap-1000") ? 2 : 1002),
          entryQuantity: index + 1,
          balanceQuantity: ((index + 1) * (index + 2)) / 2,
          createdAt,
          updatedAt: createdAt,
        }));
        await db.insert(schema.kardex).values(entries);
      }
      const exactLimit = await getReportRows(a.id, {
        report: "movements",
        from: "2026-11-03",
        to: "2026-11-03",
        warehouseId: warehouseA.id,
        productId: productA!.id,
      });
      assert.equal(exactLimit.rows.length, 1000);
      assert.equal(exactLimit.truncated, false);
      assert.equal(exactLimit.limit, 1000);
      const overLimitFilters = {
        report: "movements",
        movementType: MovementType.ENTRY,
        from: "2026-11-04",
        to: "2026-11-04",
        warehouseId: warehouseA.id,
        productId: productA!.id,
      } as const;
      const overLimit = await getReportRows(a.id, overLimitFilters);
      assert.equal(overLimit.rows.length, 1000);
      assert.equal(overLimit.truncated, true);
      assert.equal(overLimit.limit, 1000);
      const csvHeaders = Object.keys(overLimit.rows[0]!);
      const csvRecords = overLimit.rows as Record<string, unknown>[];
      const limitedCsv = buildCSV(
        csvHeaders,
        csvRecords.map((row) => csvHeaders.map((key) => row[key]))
      );
      assert.equal(limitedCsv.split("\n").length, 1001);
      assert.ok(!limitedCsv.includes("Resultado truncado a 1000 filas"));

      const [user] = await db
        .insert(schema.users)
        .values({
          name: `Report user ${marker}`,
          paternalLastName: "Integration",
          maternalLastName: "Test",
          email: `report-${marker}@example.test`,
          password: "unused-integration-password",
        })
        .returning();
      assert.ok(user);
      await db.insert(schema.memberships).values({
        userId: user.id,
        companyId: a.id,
        role: movementConstants.UserRole.ADMIN,
      });

      const [largeProduct] = await db
        .insert(schema.products)
        .values({
          companyId: a.id,
          name: `large stock ${marker}`,
          sku: `large-${marker}`,
          categoryId: category!.id,
          minStock: 5,
        })
        .returning();
      assert.ok(largeProduct);
      const [largeVariant] = await db
        .insert(schema.productVariants)
        .values({
          companyId: a.id,
          productId: largeProduct.id,
          name: "Unique",
          sku: `large-var-${marker}`,
        })
        .returning();
      assert.ok(largeVariant);
      const { MovementsService } =
        await import("../src/models/movements/mvc/service");
      for (const warehouse of [warehouseA, warehouseOther]) {
        await MovementsService.create(
          {
            type: movementConstants.MovementType.ENTRY,
            reason: movementConstants.MovementReason.MANUAL,
            warehouseDestinationId: warehouse.id,
            items: [
              {
                productId: largeProduct.id,
                variantId: largeVariant.id,
                quantity: 2_000_000_000,
                unitCostCents: null,
              },
            ],
          },
          a.id,
          user.id
        );
      }
      const largeQuery = {
        report: "category",
        productId: largeProduct.id,
      } as const;
      const { rows: largeRows } = await getReportRows(a.id, largeQuery);
      assert.equal(largeRows[0]?.quantity, 4_000_000_000);
      const { getInventoryAlertConditions } =
        await import("../src/models/inventory-alerts/queries");
      const conditions = await getInventoryAlertConditions(a.id, new Date());
      assert.equal(
        conditions.some((row) => row.productId === largeProduct.id),
        false
      );

      await db.insert(schema.memberships).values({
        userId: user.id,
        companyId: b.id,
        role: movementConstants.UserRole.ADMIN,
      });
      const legacyPosition = { companyId: b.id, productId: productB!.id, variantId: variantB.id };
      const { KardexService } = await import("../src/models/kardex/mvc/service");
      const [missingHistory] = (await KardexService.getValuationIssues(b.id, 1)).issues;
      assert.equal(missingHistory?.variantId, variantB.id);
      assert.equal(missingHistory?.issue, "missing_history");
      const movementKind = { type: movementConstants.MovementType.EXIT, reason: movementConstants.MovementReason.MANUAL };
      const [legacyExit] = await db.insert(schema.movements).values({
        ...movementKind, companyId: b.id, warehouseOriginId: warehouseB.id,
      }).returning();
      const [legacyItem] = await db.insert(schema.movementItems).values({
        ...legacyPosition, movementId: legacyExit!.id, quantity: 1,
      }).returning();
      await db.insert(schema.kardex).values({
        ...legacyPosition, ...movementKind, warehouseId: warehouseB.id,
        movementId: legacyExit!.id, movementItemId: legacyItem!.id,
        sequence: 1, exitQuantity: 1, balanceQuantity: 0, balanceValueCents: BigInt(19),
      });
      const valuation = () => getDashboardMetrics(b.id, {
        products: false, warehouses: false, lowStock: false, valuation: true,
      });
      const stockPosition = (variantId: string) => and(
        eq(schema.stock.companyId, b.id),
        eq(schema.stock.warehouseId, warehouseB.id),
        eq(schema.stock.variantId, variantId)
      );
      await db.update(schema.stock).set({ quantity: 0, kardexSequence: 1 })
        .where(stockPosition(variantB.id));
      const depleted = await valuation();
      assert.equal(depleted.valuationComplete, true);
      assert.equal(depleted.valuationCents, BigInt(0), "depleted legacy stock must not contribute residual value");

      const valuedVariants = await db.insert(schema.productVariants).values(
        Array.from({ length: 3 }, (_, index) => ({
          companyId: b.id, productId: productB!.id, name: `Valued ${index + 1}`,
          sku: `valued-${index + 1}-${marker}`,
        }))
      ).returning();
      const maxInt = 2_147_483_647;
      const maxUnitCostInSoles = maxInt / 100;
      await MovementsService.create({
        type: movementConstants.MovementType.ENTRY,
        reason: movementConstants.MovementReason.MANUAL,
        warehouseDestinationId: warehouseB.id,
        items: valuedVariants.map((variant) => ({
          productId: productB!.id, variantId: variant.id, quantity: maxInt, unitCostCents: maxUnitCostInSoles,
        })),
      }, b.id, user.id);
      const sum = BigInt(maxInt) * BigInt(maxInt) * BigInt(3);
      const completeValue = await valuation();
      assert.equal(completeValue.valuationComplete, true);
      assert.equal(completeValue.valuationCents, sum);

      const alteredPosition = stockPosition(valuedVariants[0]!.id);
      const [recordedBalance] = await db.select().from(schema.kardex).where(and(
        eq(schema.kardex.companyId, b.id), eq(schema.kardex.variantId, valuedVariants[0]!.id)
      ));
      assert.ok(recordedBalance);
      const [nextBalance] = await db.insert(schema.kardex).values({
        ...recordedBalance,
        id: randomUUID(),
        sequence: 2,
        balanceValueCents: recordedBalance.balanceValueCents + BigInt(1),
      }).returning();
      assert.ok(nextBalance);
      const staleSequence = await valuation();
      assert.equal(staleSequence.valuationCents, undefined, "an older matching balance cannot back the valuation");
      const staleIssues = await KardexService.getValuationIssues(b.id, 1);
      assert.deepEqual(staleIssues.issues.map(({ variantId, issue }) => [variantId, issue]), [
        [valuedVariants[0]!.id, "sequence_mismatch"],
      ]);
      await db.delete(schema.kardex).where(eq(schema.kardex.id, nextBalance.id));

      await db.update(schema.stock).set({ quantity: maxInt - 1 }).where(alteredPosition);
      const mismatchedValue = await valuation();
      assert.equal(mismatchedValue.valuationComplete, false);
      assert.equal(mismatchedValue.valuationCents, undefined);
      const [quantityIssue] = (await KardexService.getValuationIssues(b.id, 1)).issues;
      assert.equal(quantityIssue?.issue, "quantity_mismatch");
      assert.deepEqual([quantityIssue?.stockQuantity, quantityIssue?.kardexQuantity], [maxInt - 1, maxInt]);
      await db.update(schema.stock).set({ quantity: maxInt }).where(alteredPosition);

      const localIssues = (await KardexService.getValuationIssues(a.id, 1)).issues;
      assert.equal(localIssues.find(({ stockId }) => stockA.id === stockId)?.issue, "sequence_mismatch");
      assert.equal(localIssues.find(({ variantId }) => largeVariant.id === variantId)?.issue, "unvalued_balance");
      assert.ok(localIssues.every(({ productId }) => productId !== productB!.id));
      assert.deepEqual(await KardexService.getValuationIssues(b.id, 1), { issues: [], hasNext: false });

      const invalidPositions = [
        { productId: productB!.id, variantId: valuedVariants[0]!.id, warehouseId: warehouseA.id },
        { productId: productB!.id, variantId: variantA.id, warehouseId: warehouseB.id },
        { productId: productA!.id, variantId: variantA.id, warehouseId: warehouseB.id },
      ];
      const invalidStock = await db.insert(schema.stock).values(invalidPositions.map((position) => ({
        ...position, companyId: b.id, quantity: 3, kardexSequence: 1,
      }))).returning({ id: schema.stock.id });
      const invalidLedger = await db.insert(schema.kardex).values(invalidPositions.map((position) => ({
        ...recordedBalance, ...position, id: randomUUID(), companyId: b.id,
        sequence: 1, entryQuantity: 3, exitQuantity: 0, balanceQuantity: 3,
        unitCostCents: 259, totalCostCents: BigInt(777), balanceValueCents: BigInt(777),
      }))).returning({ id: schema.kardex.id });
      const invalidValue = await valuation();
      assert.equal(invalidValue.valuationComplete, false, "Inconsistent stock references must block a complete valuation");
      assert.equal(invalidValue.valuationCents, undefined);
      assert.deepEqual(invalidValue.valuationIssues, { invalidPositions: true, costOrHistory: false });
      const invalidIssues = (await KardexService.getValuationIssues(b.id, 1)).issues;
      assert.equal(invalidIssues.length, invalidStock.length);
      assert.deepEqual((await KardexService.getValuationIssues(b.id, 1, "referencias")).issues, invalidIssues);
      assert.deepEqual(await KardexService.getValuationIssues(b.id, 1, "costos-y-saldos"), { issues: [], hasNext: false });
      const identifiers = [
        [productB!.id, valuedVariants[0]!.id, null],
        [productB!.id, null, warehouseB.id],
        [null, null, warehouseB.id],
      ];
      for (const [index, row] of invalidStock.entries()) {
        const issue = invalidIssues.find(({ stockId }) => stockId === row.id);
        assert.ok(issue);
        assert.equal(issue.issue, "invalid_position");
        assert.equal(issue.kardexQuantity, null);
        assert.deepEqual([issue.productId, issue.variantId, issue.warehouseId], identifiers[index]);
      }

      const { SignJWT } = await import("jose");
      const signSession = (account: typeof user, companyId: string, role: string) =>
        new SignJWT({
          userId: account.id,
          email: account.email,
          name: account.name,
          sessionVersion: account.sessionVersion,
          companyId,
          role,
        })
          .setProtectedHeader({ alg: "HS256" })
          .setExpirationTime("10m")
          .sign(new TextEncoder().encode(process.env.JWT_SECRET));
      const cookieToken = await signSession(user, a.id, movementConstants.UserRole.ADMIN);
      const portServer = createServer();
      await new Promise<void>((resolve, reject) => {
        portServer.once("error", reject);
        portServer.listen(0, "127.0.0.1", () => resolve());
      });
      const address = portServer.address();
      assert.ok(address && typeof address !== "string");
      const port = address.port;
      await new Promise<void>((resolve, reject) =>
        portServer.close((error) => (error ? reject(error) : resolve()))
      );
      const projectRoot = process.cwd();
      let tempProject: string | undefined;
      let server: ReturnType<typeof spawn> | undefined;
      let serverErrors = "";
      const origin = `http://127.0.0.1:${port}`;
      try {
        tempProject = await mkdtemp(
          join(tmpdir(), `inventra-report-next-${randomUUID()}-`)
        );
        await Promise.all(
          ["src", "public"].map((directory) =>
            cp(join(projectRoot, directory), join(tempProject!, directory), {
              recursive: true,
            })
          )
        );
        await Promise.all(
          [
            "package.json",
            "tsconfig.json",
            "next.config.mjs",
            "postcss.config.mjs",
          ].map((file) =>
            copyFile(join(projectRoot, file), join(tempProject!, file))
          )
        );
        await symlink(
          resolve(projectRoot, "node_modules"),
          join(tempProject, "node_modules"),
          "dir"
        );
        server = spawn(
          resolve(tempProject, "node_modules/.bin/next"),
          [
            "dev",
            "--webpack",
            "--hostname",
            "127.0.0.1",
            "--port",
            String(port),
          ],
          {
            cwd: tempProject,
            env: { ...process.env, PORT: String(port) },
            stdio: ["ignore", "ignore", "pipe"],
          }
        );
        server.stderr?.on("data", (chunk: Buffer) => {
          serverErrors = `${serverErrors}${chunk.toString()}`.slice(-4000);
        });
        let ready = false;
        for (let attempt = 0; attempt < 90; attempt++) {
          if (server.exitCode !== null)
            throw new Error(
              `Next.js server exited with ${server.exitCode}: ${serverErrors}`
            );
          try {
            await fetch(`${origin}/login`);
            ready = true;
            break;
          } catch {
            await delay(1000);
          }
        }
        assert.ok(ready, "Next.js HTTP server did not become ready");
        const auth = { cookie: `session=${cookieToken}` };
        const dashboardPage = await fetch(`${origin}/dashboard`, {
          headers: auth,
        });
        assert.equal(dashboardPage.status, 200);
        const dashboardHtml = await dashboardPage.text();
        assert.match(dashboardHtml, />4,000,000,000</);
        assert.match(dashboardHtml, /<th scope="col"[^>]*>Día UTC<\/th>/);
        assert.match(dashboardHtml, />Valoración incompleta</);
        assert.match(dashboardHtml, /Hay existencias con costo desconocido o con diferencias en el saldo de Kardex\./);
        const diagnosisPath = "/dashboard/operaciones/kardex/valoracion";
        const balancesPath = `${diagnosisPath}?motivo=costos-y-saldos`;
        const referencesPath = `${diagnosisPath}?motivo=referencias`;
        assert.ok(dashboardHtml.includes(`href="${balancesPath}"`));
        assert.ok(!dashboardHtml.includes(`href="${referencesPath}"`));
        const diagnosis = await fetch(`${origin}${balancesPath}`, { headers: auth });
        assert.equal(diagnosis.status, 200);
        const diagnosisHtml = await diagnosis.text();
        assert.ok(diagnosisHtml.includes(`href="/dashboard/almacenes/stock?stockId=${stockA.id}"`));
        assert.ok(diagnosisHtml.includes(`aria-describedby="posicion-${stockA.id}"`));
        assert.match(diagnosisHtml, /El saldo del Kardex carece de valor positivo/);
        assert.ok(!diagnosisHtml.includes(productB!.name));
        const valuationToken = await signSession(user, b.id, movementConstants.UserRole.ADMIN);
        const valuationAuth = { cookie: `session=${valuationToken}` };
        const [reviewDashboard, reviewDiagnosis, emptyDiagnosis] = await Promise.all([
          fetch(`${origin}/dashboard`, { headers: valuationAuth }),
          fetch(`${origin}${referencesPath}`, { headers: valuationAuth }),
          fetch(`${origin}${balancesPath}`, { headers: valuationAuth }),
        ]);
        assert.equal(reviewDashboard.status, 200);
        assert.equal(reviewDiagnosis.status, 200);
        assert.equal(emptyDiagnosis.status, 200);
        const emptyDiagnosisHtml = await emptyDiagnosis.text();
        assert.match(emptyDiagnosisHtml, />No hay posiciones pendientes por este motivo\.</);
        assert.match(emptyDiagnosisHtml, />Todos los motivos<\/a>/);
        const reviewDashboardHtml = await reviewDashboard.text();
        assert.match(reviewDashboardHtml, />Valoración incompleta</);
        assert.match(reviewDashboardHtml, /referencias de producto, variante o almacén que requieren revisión/);
        assert.doesNotMatch(reviewDashboardHtml, /Hay existencias con costo desconocido/);
        assert.ok(reviewDashboardHtml.includes(`href="${referencesPath}"`));
        assert.ok(!reviewDashboardHtml.includes(`href="${balancesPath}"`));
        const reviewDiagnosisHtml = await reviewDiagnosis.text();
        assert.match(reviewDiagnosisHtml, /Las referencias de esta posición de inventario requieren revisión/);
        assert.match(reviewDiagnosisHtml, />Pendiente de validar<\/dd>/);
        assert.doesNotMatch(reviewDiagnosisHtml, />Ver Kardex<\/a>/);
        for (const reference of [productA!.id, variantA.id, warehouseA.id, productA!.name, variantA.sku, warehouseA.name]) {
          assert.ok(!reviewDiagnosisHtml.includes(reference), "Invalid references must not expose another workspace");
        }
        for (const { id } of invalidStock) {
          assert.ok(reviewDiagnosisHtml.includes(`href="/dashboard/almacenes/stock?stockId=${id}"`));
        }
        await db.delete(schema.kardex).where(inArray(schema.kardex.id, invalidLedger.map(({ id }) => id)));
        await db.delete(schema.stock).where(inArray(schema.stock.id, invalidStock.map(({ id }) => id)));
        const valuedDashboard = await fetch(`${origin}/dashboard`, {
          headers: valuationAuth,
        });
        assert.equal(valuedDashboard.status, 200);
        const valuedHtml = await valuedDashboard.text();
        assert.match(valuedHtml, /138,350,580,423,972,618\.27/);
        assert.doesNotMatch(dashboardHtml, /138,350,580,423,972,618\.27/);
        assert.match(dashboardHtml, /href="\/dashboard\/inventario\/productos"[^>]*>Productos \(total\)<\/a>/);
        assert.match(dashboardHtml, /href="\/dashboard\/almacenes\/mis-almacenes"[^>]*>Almacenes \(total\)<\/a>/);
        assert.match(dashboardHtml, /href="\/dashboard\/alertas"[^>]*>Alertas activas<\/a>/);
        assert.ok(dashboardHtml.includes(`report=warehouse&amp;warehouseId=${warehouseA.id}&amp;positiveStock=true#report-result`));
        const lowStockReportPath = "/dashboard/reportes?report=low-stock#report-result";
        assert.match(dashboardHtml, /href="\/dashboard\/reportes\?report=low-stock#report-result"[^>]*>Productos con stock bajo<\/a>/);
        const reportUrl = `${origin}/dashboard/reportes?report=stock`;
        const exportUrl = `${origin}/dashboard/reportes/export?report=stock`;
        const largeReportParams = new URLSearchParams(largeQuery);
        const [largeReportPage, largeReportExport] = await Promise.all([
          fetch(`${origin}/dashboard/reportes?${largeReportParams}`, {
            headers: auth,
          }),
          fetch(`${origin}/dashboard/reportes/export?${largeReportParams}`, {
            headers: auth,
          }),
        ]);
        assert.equal(largeReportPage.status, 200);
        const largeReportHtml = await largeReportPage.text();
        assert.match(largeReportHtml, />4000000000</);
        assert.match(largeReportHtml, />Categoría<\/th>/);
        assert.match(
          largeReportHtml,
          /<a(?=[^>]*\shref="\/dashboard\/reportes\/export\?)(?=[^>]*\sdownload="")[^>]*>Exportar CSV<\/a>/
        );
        assert.equal(largeReportExport.status, 200);
        assert.ok((await largeReportExport.text()).includes(`,"4000000000","${largeVariant.sku}"`));

        const pagedParams = new URLSearchParams(overLimitFilters);
        const fetchReportPage = async (page: number) => {
          const response = await fetch(`${origin}/dashboard/reportes?${pagedParams}&page=${page}`, { headers: auth });
          assert.equal(response.status, 200);
          return response.text();
        };
        const reportRows = (html: string) => {
          assert.match(html, /<table\b[^>]*\baria-labelledby="report-result"/);
          // React can send data rows in later fragments outside the initial tbody.
          return Array.from(html.matchAll(/<tr\b[^>]*data-slot="table-row"[^>]*>[\s\S]*?<\/tr>/g), ([row]) => row)
            .filter((row) => /<td\b[^>]*data-slot="table-cell"/.test(row));
        };
        const firstReportPage = await fetchReportPage(1);
        const firstRows = reportRows(firstReportPage);
        assert.equal(firstRows.length, 25);
        assert.match(firstReportPage, /Filas 1–25/);
        assert.match(firstReportPage, /movementType=entry&amp;page=2#report-result/);
        assert.match(firstRows.join(""), />1001<\/td>/);
        assert.doesNotMatch(firstRows.join(""), />976<\/td>/);
        const secondReportPage = await fetchReportPage(2);
        const secondRows = reportRows(secondReportPage);
        assert.equal(secondRows.length, 25);
        assert.match(secondReportPage, /Filas 26–50/);
        assert.match(secondRows.join(""), />976<\/td>/);
        assert.doesNotMatch(secondRows.join(""), />1001<\/td>/);
        const tailReportPage = await fetchReportPage(41);
        const tailRows = reportRows(tailReportPage);
        assert.equal(tailRows.length, 1);
        assert.match(tailRows[0]!, />1<\/td>/);
        assert.match(await fetchReportPage(42), /Volver a la primera página/);

        const paginatedExport = `${origin}/dashboard/reportes/export?${pagedParams}`;
        const [initialCsv, laterCsv] = await Promise.all([
          fetch(`${paginatedExport}&page=1`, { headers: auth }),
          fetch(`${paginatedExport}&page=41`, { headers: auth }),
        ]);
        assert.equal(initialCsv.status, 200);
        assert.equal(laterCsv.status, 200);
        assert.equal(laterCsv.headers.get("X-Export-Truncated"), "true");
        assert.equal(laterCsv.headers.get("Cache-Control"), "private, no-store");
        const laterCsvText = await laterCsv.text();
        assert.equal(laterCsvText.split("\n").length, 1001);
        assert.equal(laterCsvText, await initialCsv.text());

        const exitParams = "report=movements&from=2026-11-02&to=2026-11-02&movementType=exit";
        const [exitPage, exitExport] = await Promise.all([
          fetch(`${origin}/dashboard/reportes?${exitParams}`, { headers: auth }),
          fetch(`${origin}/dashboard/reportes/export?${exitParams}`, { headers: auth }),
        ]);
        assert.equal(exitPage.status, 200);
        assert.equal(exitExport.status, 200);
        const exitTable = reportRows(await exitPage.text()).join("");
        const exitCsv = await exitExport.text();
        for (const result of [exitTable, exitCsv]) {
          assert.ok(result.includes(`before-end-${marker}`));
          assert.ok(!result.includes(`at-start-${marker}`) && !result.includes(`before-start-${marker}`));
        }

        const unauthenticatedPage = await fetch(reportUrl, {
          redirect: "manual",
        });
        assert.equal(unauthenticatedPage.status, 307);
        const unauthenticatedExport = await fetch(exportUrl, {
          redirect: "manual",
        });
        assert.equal(unauthenticatedExport.status, 307);

        const reversedDates = `report=movements&from=2026-12-02&to=2026-12-01&productId=${inactiveProduct.id}`;
        const [reversedPage, reversedExport] = await Promise.all([
          fetch(`${origin}/dashboard/reportes?${reversedDates}`, { headers: auth }),
          fetch(`${origin}/dashboard/reportes/export?${reversedDates}`, { headers: auth }),
        ]);
        const reversedHtml = await reversedPage.text();
        assert.equal(reversedPage.status, 200);
        assert.match(reversedHtml, /Desde \(UTC\)/);
        assert.match(reversedHtml, /Hasta \(UTC\)/);
        assert.match(reversedHtml, /La fecha inicial debe ser igual o anterior a la final/);
        assert.match(reversedHtml, />Ver reporte<\/button>/);
        assert.match(reversedHtml, /name="from"[^>]*value="2026-12-02"|value="2026-12-02"[^>]*name="from"/);
        assert.match(reversedHtml, /name="to"[^>]*value="2026-12-01"|value="2026-12-01"[^>]*name="to"/);
        assert.ok(reversedHtml.includes(inactiveProduct.name));
        assert.ok(reversedHtml.includes(inactiveProduct.sku));
        assert.doesNotMatch(reversedHtml, />Exportar CSV<\/a>/);
        assert.equal(reversedExport.status, 400);

        const noMovements = "report=movements&from=1900-01-01&to=1900-01-01";
        const [emptyPage, emptyExport] = await Promise.all([
          fetch(`${origin}/dashboard/reportes?${noMovements}`, { headers: auth }),
          fetch(`${origin}/dashboard/reportes/export?${noMovements}`, { headers: auth }),
        ]);
        assert.equal(emptyPage.status, 200);
        const emptyHtml = await emptyPage.text();
        assert.match(emptyHtml, /No hay resultados con estos filtros\./);
        assert.ok(!emptyHtml.includes(inactiveProduct.name), "empty unfiltered report must not render catalog options");
        assert.equal(emptyExport.status, 200);
        assert.equal(await emptyExport.text(), buildCSV(movementHeaders, []));
        const [viewer] = await db
          .insert(schema.users)
          .values({
            name: `Report viewer ${marker}`,
            paternalLastName: "Integration",
            maternalLastName: "Test",
            email: `report-viewer-${marker}@example.test`,
            password: "unused-integration-password",
          })
          .returning();
        assert.ok(viewer);
        await db.insert(schema.memberships).values([
          { userId: viewer.id, companyId: a.id, role: movementConstants.UserRole.VIEWER },
          { userId: viewer.id, companyId: b.id, role: movementConstants.UserRole.CLERK },
        ]);
        const viewerToken = await signSession(viewer, a.id, movementConstants.UserRole.VIEWER);
        const clerkToken = await signSession(viewer, b.id, movementConstants.UserRole.CLERK);
        const clerkAuth = { cookie: `session=${clerkToken}` };
        const clerkDashboard = await fetch(`${origin}/dashboard`, { headers: clerkAuth });
        assert.equal(clerkDashboard.status, 200);
        const clerkHtml = await clerkDashboard.text();
        assert.doesNotMatch(clerkHtml, /report=movements/);
        assert.doesNotMatch(clerkHtml, /report=warehouse/);
        assert.doesNotMatch(clerkHtml, /Valoración interna|138,350,580,423,972,618\.27/);
        assert.ok(!clerkHtml.includes(`href="${lowStockReportPath}"`));
        assert.match(clerkHtml, /href="\/dashboard\/alertas\?tipo=stock_low"[^>]*>Productos con stock bajo<\/a>/);
        const clerkLowStock = await fetch(`${origin}/dashboard/alertas?tipo=stock_low`, { headers: clerkAuth });
        assert.equal(clerkLowStock.status, 200);
        assert.match(await clerkLowStock.text(), /<option value="stock_low" selected="">Stock bajo<\/option>/);
        const viewerPage = await fetch(reportUrl, {
          headers: { cookie: `session=${viewerToken}` },
          redirect: "manual",
        });
        const viewerExport = await fetch(exportUrl, {
          headers: { cookie: `session=${viewerToken}` },
        });
        assert.equal(viewerPage.status, 200);
        assert.equal(viewerExport.status, 403);
        const viewerAuth = { cookie: `session=${viewerToken}` };
        await db.insert(schema.products).values(Array.from({ length: 21 }, (_, index) => ({
          companyId: a.id, name: `A catálogo ${index} ${marker}`, sku: `catalog-${marker}-${index}`,
        })));
        const productOptions = (query: string) => fetch(
          `${origin}/api/v1/products/options?${new URLSearchParams({ includeInactive: "true", q: query })}`,
          { headers: viewerAuth }
        );
        const firstOptionsResponse = await productOptions("");
        assert.equal(firstOptionsResponse.status, 200);
        const firstOptions = await firstOptionsResponse.json();
        assert.equal(firstOptions.length, 20);
        assert.ok(firstOptions.every(({ id }: { id: string }) => id !== inactiveProduct.id));
        const searchedInactive = await productOptions(inactiveProduct.sku);
        assert.equal(searchedInactive.status, 200);
        assert.deepEqual((await searchedInactive.json()).map(({ id, isActive }: { id: string; isActive: boolean }) =>
          ({ id, isActive })), [{ id: inactiveProduct.id, isActive: false }]);
        const searchedForeign = await productOptions(productB!.sku);
        assert.equal(searchedForeign.status, 200);
        assert.deepEqual(await searchedForeign.json(), []);
        const viewerDiagnosis = await fetch(`${origin}${balancesPath}`, { headers: viewerAuth, redirect: "manual" });
        const deniedDiagnosisHtml = await viewerDiagnosis.text();
        if (viewerDiagnosis.status === 307) {
          assert.equal(viewerDiagnosis.headers.get("location"), "/dashboard/acceso-restringido");
        } else {
          assert.equal(viewerDiagnosis.status, 200);
          assert.match(deniedDiagnosisHtml, /<meta\b(?=[^>]*http-equiv="refresh")[^>]*content="1;url=\/dashboard\/acceso-restringido"/);
        }
        assert.doesNotMatch(deniedDiagnosisHtml, /aria-label="Posiciones por revisar/);
        assert.ok(!deniedDiagnosisHtml.includes(`posicion-${stockA.id}`));
        const viewerSummary = await fetch(`${origin}/dashboard`, { headers: viewerAuth }).then((response) => response.text());
        assert.ok(!viewerSummary.includes(`href="${balancesPath}"`));
        assert.ok(viewerSummary.includes(`href="${lowStockReportPath}"`));

        for (const key of ["productId", "warehouseId"] as const) {
          const foreignId: string =
            key === "productId" ? productB!.id : warehouseB.id;
          const values: string[] = [foreignId, unavailable];
          for (const value of values) {
            const query = new URLSearchParams({
              report: "stock",
              [key]: value,
            });
            const pageResponse = await fetch(
              `${origin}/dashboard/reportes?${query}`,
              { headers: auth }
            );
            const exportResponse = await fetch(
              `${origin}/dashboard/reportes/export?${query}`,
              { headers: auth }
            );
            const pageText = await pageResponse.text();
            const exportBody = await exportResponse.json();
            const pageError = pageText.match(
              /El producto o almacén seleccionado no está disponible\./
            )?.[0];
            assert.equal(pageResponse.status, 200);
            assert.equal(
              pageError,
              "El producto o almacén seleccionado no está disponible."
            );
            assert.equal(pageText.includes(productB!.name), false);
            assert.match(pageText, />Ver reporte<\/button>/);
            assert.doesNotMatch(pageText, />Exportar CSV<\/a>/);
            assert.equal(exportResponse.status, 400);
            assert.deepEqual(exportBody, {
              message: "El producto o almacén seleccionado no está disponible",
            });
            if (value === foreignId) {
              assert.equal(pageResponse.status, 200);
              assert.equal(exportResponse.status, 400);
            }
          }
        }

        const validReferences: ["productId" | "warehouseId", string][] = [
          ["productId", productA!.id],
          ["warehouseId", warehouseA.id],
        ];
        for (const [key, value] of validReferences) {
          const query = new URLSearchParams({ report: "stock", [key]: value });
          const pageResponse = await fetch(`${reportUrl}&${query}`, {
            headers: auth,
          });
          const exportResponse = await fetch(`${exportUrl}&${query}`, {
            headers: auth,
          });
          const pageText = await pageResponse.text();
          const csvText = await exportResponse.text();
          assert.equal(pageResponse.status, 200);
          assert.equal(exportResponse.status, 200);
          assert.ok(pageText.includes(productA!.name));
          assert.ok(csvText.includes(productA!.name));
          assert.ok(pageText.includes(`>${variantA.sku}</span>`));
          assert.ok(csvText.includes(variantA.sku));
          assert.match(pageText, />Cantidad física<\/th>/);
          assert.match(pageText, />Reservado<\/th>/);
          assert.match(pageText, />Transferible<\/th>/);
          assert.ok(pageText.includes(`href="/dashboard/almacenes/stock?stockId=${stockA.id}"`));
          if (key === "productId") assert.equal(csvText, csv);
          assert.equal(pageText.includes(productB!.name), false);
          assert.equal(csvText.includes(productB!.name), false);
        }

        const lowStockPage = await fetch(`${origin}/dashboard/reportes?report=low-stock`, { headers: auth });
        assert.equal(lowStockPage.status, 200);
        const lowStockHtml = await lowStockPage.text();
        assert.ok(lowStockHtml.includes(`href="/dashboard/almacenes/stock?stockProductId=${productA!.id}"`));
        assert.match(lowStockHtml, />Cantidad física<\/th>/);
        assert.match(lowStockHtml, />Mínimo global<\/th>/);

        const movementQuery = new URLSearchParams({
          ...transferDateFilter,
          productId: productA!.id,
          warehouseId: warehouseOther.id,
        });
        const [movementPage, movementExport, viewerMovementPage] = await Promise.all([
          fetch(`${origin}/dashboard/reportes?${movementQuery}`, { headers: auth }),
          fetch(`${origin}/dashboard/reportes/export?${movementQuery}`, { headers: auth }),
          fetch(`${origin}/dashboard/reportes?${movementQuery}`, { headers: viewerAuth }),
        ]);
        assert.equal(movementPage.status, 200);
        const movementHtml = await movementPage.text();
        assert.ok(movementHtml.includes(`href="/dashboard/operaciones/movimientos/${transfer.id}"`));
        const lotKardex = `href="/dashboard/operaciones/kardex?movementId=${transfer.id}&amp;lotId=${destinationLot.id}"`;
        assert.ok(movementHtml.includes(lotKardex));
        assert.equal(viewerMovementPage.status, 200);
        const viewerMovementHtml = await viewerMovementPage.text();
        assert.ok(viewerMovementHtml.includes(`Lote ${transferLotNumber}</span>`));
        assert.ok(!viewerMovementHtml.includes(lotKardex));
        assert.equal(movementExport.status, 200);
        assert.equal(await movementExport.text(), expectedTransferCsv);
        const costDetailUrl = `${origin}/dashboard/operaciones/movimientos/${transfer.id}`;
        const [adminCostPage, viewerCostPage] = await Promise.all([
          fetch(costDetailUrl, { headers: auth }),
          fetch(costDetailUrl, { headers: viewerAuth }),
        ]);
        assert.equal(adminCostPage.status, 200);
        const adminCostHtml = await adminCostPage.text();
        assert.match(adminCostHtml, /Costo total aplicado/);
        assert.match(adminCostHtml, /S\/\s37\.00/);
        assert.equal(viewerCostPage.status, 200);
        const viewerCostHtml = await viewerCostPage.text();
        assert.match(viewerCostHtml, /Costo unitario de partida/);
        assert.doesNotMatch(viewerCostHtml, /Costo total aplicado|S\/\s37\.00/);

        const [sameNameVariant] = await db.insert(schema.productVariants).values({
          companyId: a.id, productId: productA!.id, name: variantA.name, sku: `same-name-${marker}`,
        }).returning();
        assert.ok(sameNameVariant);
        await db.insert(schema.stock).values({
          companyId: a.id, productId: productA!.id, variantId: sameNameVariant.id,
          warehouseId: warehouseA.id, quantity: 0,
        });
        const sameNameRows = await getReportRows(a.id, {
          report: "category", productId: productA!.id, warehouseId: warehouseA.id,
        });
        assert.deepEqual(new Set(sameNameRows.rows.map(({ variant }) => variant)), new Set([variantA.name]));
        assert.deepEqual(new Set(sameNameRows.rows.map(({ variantSku }) => variantSku)),
          new Set([variantA.sku, sameNameVariant.sku]));
      } finally {
        if (server) {
          server.kill("SIGTERM");
          await new Promise<void>((resolve) => {
            if (server!.exitCode !== null) return resolve();
            server!.once("exit", () => resolve());
            setTimeout(() => {
              server!.kill("SIGKILL");
              resolve();
            }, 5000).unref();
          });
        }
        if (tempProject)
          await rm(tempProject, { recursive: true, force: true });
      }
    } finally {
      await integrationDb?.$client.end();
      await client.end();
    }
  }
);
