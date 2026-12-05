import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";

import { and, eq, inArray } from "drizzle-orm";
import type { PoolClient } from "pg";

import { limaCalendarDate } from "../src/lib/lima-calendar";
import { prepareTestSchema } from "./helpers/postgres-schema";

const databaseUrl = process.env.TEST_DATABASE_URL;

test(
  "purchase receipt retries and concurrent idempotency keys apply inventory once",
  {
    skip: !databaseUrl
      ? "Set TEST_DATABASE_URL to a disposable loopback tenant_test PostgreSQL database"
      : false,
  },
  async (context) => {
    const target = new URL(databaseUrl!);
    assert.ok(["127.0.0.1", "localhost", "::1"].includes(target.hostname));
    assert.equal(target.pathname, "/tenant_test");
    assert.equal(process.env.INTEGRATION_ALLOW_SCHEMA_RESET, "1");
    Object.assign(process.env, {
      NODE_ENV: "test",
      DATABASE_URL: databaseUrl,
      JWT_SECRET: "purchase-order-test-secret-never-use-in-production",
      COOKIE_SECURE: "false",
      NEXT_PUBLIC_API_URL: "http://localhost:3000",
    });

    const { Client } = await import("pg");
    const client = new Client({ connectionString: databaseUrl });
    await client.connect();
    let integrationDb: { $client: { end: () => Promise<void> } } | undefined;
    try {
      await prepareTestSchema(client, databaseUrl!, [
        "purchase_order_counters", "purchase_order_receipts",
        "purchase_order_receipt_items", "purchase_order_requests", "kardex", "stock",
      ]);

      const [
        { db },
        schema,
        { PurchaseOrdersService },
        { PurchaseOrderDraftConflictError },
        { createPurchaseOrderSchema, purchaseOrdersSearchParamsCache },
        { MovementReason, MovementType, PurchaseOrderStatus },
        { ConflictError },
        { ProductsService },
        { MovementsService },
        { SuppliersService },
        { WarehousesService },
        { updateSupplierSchema },
      ] = await Promise.all([
        import("../src/server/db/index"),
        import("../src/server/db/schema"),
        import("../src/models/purchase-orders/mvc/service"),
        import("../src/models/purchase-orders/errors"),
        import("../src/models/purchase-orders/schemas"),
        import("../src/core/constants"),
        import("../src/core/errors"),
        import("../src/models/products/mvc/service"),
        import("../src/models/movements/mvc/service"),
        import("../src/models/suppliers/mvc/service"),
        import("../src/models/warehouses/mvc/service"),
        import("../src/models/suppliers/schemas"),
      ]);
      integrationDb = db;
      const marker = randomUUID();
      const [company] = await db
        .insert(schema.companies)
        .values({ name: `PO test ${marker}`, country: "PE" })
        .returning();
      const [otherCompany] = await db
        .insert(schema.companies)
        .values({ name: `PO other tenant ${marker}`, country: "PE" })
        .returning();
      const [user] = await db
        .insert(schema.users)
        .values({
          name: `PO ${marker}`,
          paternalLastName: "Test",
          maternalLastName: "User",
          email: `po-${marker}@example.test`,
          password: "unused-test-password",
        })
        .returning();
      if (!company || !otherCompany || !user)
        throw new Error("Failed to create test company/user");

      const [supplier] = await db
        .insert(schema.suppliers)
        .values({ companyId: company.id, name: `Supplier ${marker}` })
        .returning();
      const [warehouse] = await db
        .insert(schema.warehouses)
        .values({ companyId: company.id, name: `Warehouse ${marker}` })
        .returning();
      const [product] = await db
        .insert(schema.products)
        .values({
          companyId: company.id,
          name: `Product ${marker}`,
          sku: marker,
          hasLots: true,
        })
        .returning();
      if (!supplier || !warehouse || !product)
        throw new Error("Failed to create purchase-order fixtures");
      const [variant] = await db
        .insert(schema.productVariants)
        .values({
          companyId: company.id,
          productId: product.id,
          name: `Variant ${marker}`,
          sku: `variant_${marker}%`,
          costPriceCents: 1234,
        })
        .returning();
      if (!variant) throw new Error("Failed to create test product variant");
      const [lot] = await db
        .insert(schema.lots)
        .values({
          companyId: company.id,
          productId: product.id,
          variantId: variant.id,
          warehouseId: warehouse.id,
          lotNumber: `lot-${marker}`,
          initialQuantity: 0,
          currentQuantity: 0,
        })
        .returning();
      if (!lot) throw new Error("Failed to create test lot");

      const companyId = company.id;
      const userId = user.id;
      const supplierId = supplier.id;
      const warehouseId = warehouse.id;
      const productId = product.id;
      const variantId = variant.id;

      await context.test("draft variant lookup is bounded, ranked and tenant-scoped", async () => {
        const [inactiveProduct, otherProduct] = await db.insert(schema.products).values([
          { companyId, name: "Inactive search fixture", sku: `inactive-parent-${marker}`, isActive: false },
          { companyId: otherCompany.id, name: "Foreign search fixture", sku: marker },
        ]).returning();
        assert.ok(inactiveProduct && otherProduct);
        await db.insert(schema.productVariants).values([
          ...Array.from({ length: 22 }, (_, index) => ({
            companyId, productId, name: `A ${variant.sku} ${index}`, sku: `partial-${marker}-${index}`,
          })),
          { companyId, productId, name: "Inactive", sku: `inactive-variant-${marker}`, isActive: false },
          { companyId, productId: inactiveProduct.id, name: "Inactive parent", sku: `hidden-parent-${marker}` },
          { companyId: otherCompany.id, productId: otherProduct.id, name: "Foreign exact match", sku: variant.sku },
          { companyId, productId: otherProduct.id, name: "Invalid foreign parent", sku: `cross-scope-${marker}` },
        ]);
        assert.equal((await PurchaseOrdersService.getVariantOptions(companyId)).length, 20);
        const matches = await PurchaseOrdersService.getVariantOptions(companyId, ` ${variant.sku.toUpperCase()} `);
        assert.equal(matches.length, 20);
        assert.deepEqual(matches[0], {
          id: variantId, productId, productName: product.name,
          name: variant.name, sku: variant.sku, costPriceCents: variant.costPriceCents,
        });
        const [byName] = await PurchaseOrdersService.getVariantOptions(companyId, `${product.name} ${variant.name}`);
        assert.equal(byName?.id, variantId);
        for (const term of [
          variant.sku.replace("_", "X"), `inactive-variant-${marker}`,
          `hidden-parent-${marker}`, `cross-scope-${marker}`, "Foreign exact match",
        ]) {
          assert.deepEqual(await PurchaseOrdersService.getVariantOptions(companyId, term), []);
        }
        assert.deepEqual(await PurchaseOrdersService.getFormOptions(companyId), {
          suppliers: [{ id: supplierId, name: supplier.name }],
          warehouses: [{ id: warehouseId, name: warehouse.name }],
        });
      });

      await context.test("order numbers are scoped, sequential and rolled back with the draft", async () => {
        const input = createPurchaseOrderSchema.parse({
          supplierId,
          warehouseId,
          items: [{ productId, variantId, orderedQuantity: 1, unitCostCents: 1234 }],
        });
        const legacyNumber = `PO-f${marker.slice(1)}`;
        const [legacy] = await db.insert(schema.purchaseOrders).values({
          companyId, supplierId, warehouseId, number: legacyNumber,
        }).returning();
        assert.ok(legacy);

        const orders = await Promise.all(Array.from({ length: 3 }, () =>
          PurchaseOrdersService.create(input, companyId, userId)
        ));
        assert.deepEqual(orders.map(({ number }) => number).sort(), [
          "PO-000001", "PO-000002", "PO-000003",
        ]);
        await assert.rejects(db.transaction(async (tx) => {
          const rolledBack = await PurchaseOrdersService.createInTransaction(tx, input, companyId, userId);
          assert.equal(rolledBack.number, "PO-000004");
          throw new Error("Revert the draft");
        }), /Revert the draft/);
        const nextOrder = await PurchaseOrdersService.create(input, companyId, userId);
        assert.equal(nextOrder.number, "PO-000004");
        const cancelled = await PurchaseOrdersService.cancel(nextOrder.id, companyId, nextOrder.updatedAt.toISOString());
        assert.equal(cancelled.number, nextOrder.number);
        assert.equal((await PurchaseOrdersService.create(input, companyId, userId)).number, "PO-000005");

        const [foreignSupplier] = await db.insert(schema.suppliers).values({
          companyId: otherCompany.id, name: `Supplier for number test ${marker}`,
        }).returning();
        const [foreignWarehouse] = await db.insert(schema.warehouses).values({
          companyId: otherCompany.id, name: `Warehouse for number test ${marker}`,
        }).returning();
        const [foreignVariant] = await db.select().from(schema.productVariants)
          .where(and(eq(schema.productVariants.sku, variant.sku), eq(schema.productVariants.companyId, otherCompany.id)));
        assert.ok(foreignSupplier && foreignWarehouse && foreignVariant);
        const foreignDraft = {
          supplierId: foreignSupplier.id,
          warehouseId: foreignWarehouse.id,
          items: [{ productId: foreignVariant.productId, variantId: foreignVariant.id, orderedQuantity: 1, unitCostCents: 0 }],
        };
        const foreignOrder = await PurchaseOrdersService.create(foreignDraft, otherCompany.id, userId);
        assert.equal(foreignOrder.number, "PO-000001");

        const first = orders.find(({ number }) => number === "PO-000001");
        assert.ok(first);
        for (const q of ["PO-000001", "po 1", "PO-1", "PO-0000001", legacyNumber]) {
          const filters = purchaseOrdersSearchParamsCache.parse({ q });
          const result = await PurchaseOrdersService.listPage(companyId, filters);
          assert.deepEqual(result.orders.map(({ id }) => id), [q === legacyNumber ? legacy.id : first.id]);
        }
        assert.equal((await PurchaseOrdersService.get(legacy.id, companyId)).number, legacyNumber);

        const request = { ...input, idempotencyKey: randomUUID(), notes: "Draft retry" };
        await assert.rejects(
          PurchaseOrdersService.create({ ...request, warehouseId: randomUUID() }, companyId, userId),
          /almacén/i
        );
        const [created, replayed] = await Promise.all([
          PurchaseOrdersService.create(request, companyId, userId),
          PurchaseOrdersService.create({ ...request, idempotencyKey: request.idempotencyKey.toUpperCase() }, companyId, userId),
        ]);
        assert.equal(created.number, "PO-000006");
        assert.equal(replayed.id, created.id);
        assert.equal((await PurchaseOrdersService.get(created.id, companyId)).items.length, 1);
        await assert.rejects(
          PurchaseOrdersService.create({ ...request, notes: "Different draft" }, companyId, userId),
          (error: unknown) => error instanceof ConflictError && error.code === "PURCHASE_ORDER_CREATE_KEY_REUSED"
        );

        await db.update(schema.warehouses).set({ isActive: false }).where(eq(schema.warehouses.id, warehouseId));
        try {
          assert.equal((await PurchaseOrdersService.create(request, companyId, userId)).id, created.id);
        } finally {
          await db.update(schema.warehouses).set({ isActive: true }).where(eq(schema.warehouses.id, warehouseId));
        }
        const foreignRequest = await PurchaseOrdersService.create(
          { ...foreignDraft, idempotencyKey: request.idempotencyKey }, otherCompany.id, userId
        );
        assert.notEqual(foreignRequest.id, created.id);
        assert.equal(foreignRequest.number, "PO-000002");

        const [anotherUser] = await db.insert(schema.users).values({
          name: "Another buyer", paternalLastName: "Test", maternalLastName: "User",
          email: `draft-retry-buyer-${marker}@example.test`, password: "unused",
        }).returning();
        assert.ok(anotherUser);
        const anotherRequest = await PurchaseOrdersService.create(request, companyId, anotherUser.id);
        assert.notEqual(anotherRequest.id, created.id);
        assert.equal(anotherRequest.number, "PO-000007");
      });

      await context.test("a saved draft revision rejects competing edits, sending and cancellation", async () => {
        const input = createPurchaseOrderSchema.parse({
          supplierId,
          warehouseId,
          items: [{ productId, variantId, orderedQuantity: 5, unitCostCents: 1234 }],
        });
        const order = await PurchaseOrdersService.create(input, companyId, userId);
        const futureRevision = new Date(Date.now() + 120_000);
        await db.update(schema.purchaseOrders).set({ updatedAt: futureRevision }).where(eq(schema.purchaseOrders.id, order.id));
        const expectedUpdatedAt = futureRevision.toISOString();
        const edits = [12, 23].map((quantity) => ({
          ...input,
          expectedUpdatedAt,
          notes: String(quantity),
          items: [{ productId, variantId, orderedQuantity: quantity, unitCostCents: 1234 }],
        }));
        const competing = await Promise.allSettled(edits.map((data) =>
          PurchaseOrdersService.update(order.id, data, companyId)
        ));
        const winners = competing.filter((result) => result.status === "fulfilled");
        const rejected = competing.filter((result) => result.status === "rejected");
        assert.equal(winners.length, 1);
        assert.equal(rejected.length, 1);
        assert.ok(rejected[0]?.reason instanceof PurchaseOrderDraftConflictError);

        await assert.rejects(PurchaseOrdersService.send(order.id, companyId, expectedUpdatedAt), PurchaseOrderDraftConflictError);
        await assert.rejects(PurchaseOrdersService.cancel(order.id, companyId, expectedUpdatedAt), PurchaseOrderDraftConflictError);
        await assert.rejects(PurchaseOrdersService.update(order.id, edits[0]!, otherCompany.id), /no encontrada/);
        const saved = await PurchaseOrdersService.get(order.id, companyId);
        await assert.rejects(PurchaseOrdersService.send(order.id, otherCompany.id, saved.updatedAt.toISOString()), /no encontrada/);
        await assert.rejects(PurchaseOrdersService.cancel(order.id, otherCompany.id, saved.updatedAt.toISOString()), /no encontrada/);
        assert.equal(saved.status, PurchaseOrderStatus.DRAFT);
        assert.ok(saved.updatedAt.getTime() > futureRevision.getTime());
        assert.equal(saved.updatedAt.getTime(), winners[0]?.value.updatedAt.getTime());
        assert.equal(saved.notes, winners[0]?.value.notes);
        assert.equal(saved.items[0]?.orderedQuantity, Number(saved.notes));

        const cancelled = await PurchaseOrdersService.cancel(order.id, companyId, saved.updatedAt.toISOString());
        assert.equal(cancelled.status, PurchaseOrderStatus.CANCELLED);
        assert.ok(cancelled.updatedAt.getTime() > saved.updatedAt.getTime());
      });

      async function createSentOrder() {
        const input = createPurchaseOrderSchema.parse({
          supplierId,
          warehouseId,
          expectedDate: "2026-12-04T07:45:00.000Z",
          items: [
            {
              productId,
              variantId,
              orderedQuantity: 5,
              unitCostCents: 1234,
            },
          ],
        });
        const order = await PurchaseOrdersService.create(
          input,
          companyId,
          userId
        );
        assert.equal(order.expectedDate?.toISOString(), "2026-12-04T00:00:00.000Z");
        await PurchaseOrdersService.send(order.id, companyId, order.updatedAt.toISOString());
        return order.id;
      }

      const [sameOrderId, competingOrderA, competingOrderB] = await Promise.all(
        [createSentOrder(), createSentOrder(), createSentOrder()]
      );
      assert.equal((await PurchaseOrdersService.get(sameOrderId, companyId)).items[0]?.variantSku, variant.sku);
      await assert.rejects(
        PurchaseOrdersService.get(sameOrderId, otherCompany.id),
        /no encontrada/
      );
      await assert.rejects(
        PurchaseOrdersService.create(
          createPurchaseOrderSchema.parse({
            supplierId,
            warehouseId,
            items: [
              { productId, variantId, orderedQuantity: 1, unitCostCents: 1234 },
            ],
          }),
          otherCompany.id,
          userId
        ),
        /Proveedor o almacén no encontrado/
      );
      const [sameOrder] = await db
        .select()
        .from(schema.purchaseOrderItems)
        .where(eq(schema.purchaseOrderItems.purchaseOrderId, sameOrderId));
      const [itemA] = await db
        .select()
        .from(schema.purchaseOrderItems)
        .where(eq(schema.purchaseOrderItems.purchaseOrderId, competingOrderA));
      const [itemB] = await db
        .select()
        .from(schema.purchaseOrderItems)
        .where(eq(schema.purchaseOrderItems.purchaseOrderId, competingOrderB));
      if (!sameOrder || !itemA || !itemB)
        throw new Error("Failed to create test purchase-order lines");

      const [unrelatedVariant] = await db.insert(schema.productVariants).values({
        companyId, productId, name: `Unrelated variant ${marker}`, sku: `unrelated-${marker}`,
      }).returning();
      assert.ok(unrelatedVariant);
      const [unrelatedLot] = await db.insert(schema.lots).values({
        companyId, productId, variantId: unrelatedVariant.id, warehouseId,
        lotNumber: `unrelated-${marker}`, initialQuantity: 0, currentQuantity: 0,
      }).returning();
      assert.ok(unrelatedLot);
      assert.deepEqual(
        (await PurchaseOrdersService.getLotsForOrder(sameOrderId, companyId)).map(({ id }) => id),
        [lot.id]
      );
      assert.deepEqual(await PurchaseOrdersService.getLotsForOrder(sameOrderId, otherCompany.id), []);
      await ProductsService.update(productId, { ...product, hasLots: false }, companyId, userId);
      const outdatedAllocation = {
        idempotencyKey: `outdated-lot-mode-${marker}`,
        items: [{ purchaseOrderItemId: sameOrder.id, quantity: 1, lotId: lot.id }],
      };
      await assert.rejects(
        PurchaseOrdersService.receive(sameOrderId, outdatedAllocation, companyId, userId),
        (error) => error instanceof ConflictError && /ya no se gestiona por lotes/.test(error.message)
      );
      const afterRejectedModeChange = await PurchaseOrdersService.get(sameOrderId, companyId);
      assert.equal(afterRejectedModeChange.status, PurchaseOrderStatus.SENT);
      assert.equal(afterRejectedModeChange.items[0]?.receivedQuantity, 0);
      assert.equal((await db.select().from(schema.purchaseOrderReceipts).where(
        eq(schema.purchaseOrderReceipts.idempotencyKey, outdatedAllocation.idempotencyKey)
      )).length, 0);
      await ProductsService.update(productId, { ...product, hasLots: true }, companyId, userId);

      for (const [invalidLotId, message] of [
        [null, /Debe especificar un lote/],
        [unrelatedLot.id, /lote.*ya no está disponible/],
      ] as const) {
        await assert.rejects(PurchaseOrdersService.receive(sameOrderId, {
          idempotencyKey: `rejected-${marker}`,
          items: [{ purchaseOrderItemId: sameOrder.id, quantity: 1, lotId: invalidLotId }],
        }, companyId, userId), (error) => error instanceof ConflictError && message.test(error.message));
      }

      const retryKey = `same-order-${marker}`;
      const samePayload = {
        idempotencyKey: retryKey,
        items: [
          { purchaseOrderItemId: sameOrder.id, quantity: 3, lotId: lot.id },
        ],
      };
      const alternateCase = {
        ...samePayload,
        items: [{ purchaseOrderItemId: sameOrder.id.toUpperCase(), quantity: 3, lotId: lot.id.toUpperCase() }],
      };
      const retries = await Promise.all([
        PurchaseOrdersService.receive(
          sameOrderId.toUpperCase(),
          alternateCase,
          company.id,
          user.id
        ),
        PurchaseOrdersService.receive(
          sameOrderId,
          samePayload,
          company.id,
          user.id
        ),
      ]);
      assert.equal(retries.filter((result) => result.replayed).length, 1);
      assert.equal(retries.filter((result) => !result.replayed).length, 1);
      const [partiallyReceivedOrder] = await db
        .select()
        .from(schema.purchaseOrders)
        .where(eq(schema.purchaseOrders.id, sameOrderId));
      assert.equal(partiallyReceivedOrder?.status, PurchaseOrderStatus.PARTIAL);
      const stockScope = and(
        eq(schema.stock.companyId, companyId),
        eq(schema.stock.variantId, variantId),
        eq(schema.stock.warehouseId, warehouseId)
      );
      const beforeRejectedLot = await db.select().from(schema.stock).where(stockScope);
      const rejectedLotKey = `unavailable-lot-${marker}`;
      await assert.rejects(
        PurchaseOrdersService.receive(sameOrderId, {
          idempotencyKey: rejectedLotKey,
          items: [
            { purchaseOrderItemId: sameOrder.id, quantity: 1, lotId: lot.id },
            { purchaseOrderItemId: sameOrder.id, quantity: 1, lotId: randomUUID() },
          ],
        }, companyId, userId),
        (error) => error instanceof ConflictError && /lote.*ya no está disponible/.test(error.message)
      );
      assert.deepEqual(await db.select().from(schema.stock).where(stockScope), beforeRejectedLot);
      assert.equal((await db.select().from(schema.purchaseOrderReceipts).where(
        eq(schema.purchaseOrderReceipts.idempotencyKey, rejectedLotKey)
      )).length, 0);
      await assert.rejects(
        PurchaseOrdersService.receive(
          sameOrderId,
          {
            idempotencyKey: retryKey,
            items: [
              { purchaseOrderItemId: sameOrder.id, quantity: 2, lotId: lot.id },
            ],
          },
          company.id,
          user.id
        ),
        (error) => error instanceof ConflictError && error.code === "PURCHASE_RECEIPT_KEY_REUSED"
      );
      await assert.rejects(
        PurchaseOrdersService.receive(
          sameOrderId,
          {
            idempotencyKey: `over-receipt-${marker}`,
            items: [
              { purchaseOrderItemId: sameOrder.id, quantity: 1, lotId: lot.id },
              { purchaseOrderItemId: sameOrder.id.toUpperCase(), quantity: 2, lotId: lot.id.toUpperCase() },
            ],
          },
          company.id,
          user.id
        ),
        (error) => error instanceof ConflictError && /excede/.test(error.message)
      );

      const crossOrderKey = `cross-order-${marker}`;
      const crossOrderResults = await Promise.allSettled([
        PurchaseOrdersService.receive(
          competingOrderA,
          {
            idempotencyKey: crossOrderKey,
            items: [
              { purchaseOrderItemId: itemA.id, quantity: 1, lotId: lot.id },
            ],
          },
          company.id,
          user.id
        ),
        PurchaseOrdersService.receive(
          competingOrderB,
          {
            idempotencyKey: crossOrderKey,
            items: [
              { purchaseOrderItemId: itemB.id, quantity: 1, lotId: lot.id },
            ],
          },
          company.id,
          user.id
        ),
      ]);
      assert.equal(
        crossOrderResults.filter((result) => result.status === "fulfilled")
          .length,
        1
      );
      assert.equal(
        crossOrderResults.filter((result) => result.status === "rejected")
          .length,
        1
      );
      const rejectedCrossOrder = crossOrderResults.find(
        (result) => result.status === "rejected"
      );
      if (!rejectedCrossOrder || rejectedCrossOrder.status !== "rejected")
        throw new Error("Expected a domain conflict for the reused key");
      assert.ok(rejectedCrossOrder.reason instanceof ConflictError);
      assert.equal(rejectedCrossOrder.reason.code, "PURCHASE_RECEIPT_KEY_REUSED");

      const [stockRow] = await db
        .select()
        .from(schema.stock)
        .where(
          and(
            eq(schema.stock.companyId, company.id),
            eq(schema.stock.productId, product.id),
            eq(schema.stock.variantId, variant.id),
            eq(schema.stock.warehouseId, warehouse.id)
          )
        );
      const [lotRow] = await db
        .select()
        .from(schema.lots)
        .where(eq(schema.lots.id, lot.id));
      const receipts = await db
        .select()
        .from(schema.purchaseOrderReceipts)
        .where(eq(schema.purchaseOrderReceipts.companyId, company.id));
      const movements = await db
        .select()
        .from(schema.movements)
        .where(eq(schema.movements.companyId, company.id));
      const kardexRows = await db
        .select()
        .from(schema.kardex)
        .where(eq(schema.kardex.companyId, company.id));
      const movementItems = await db
        .select()
        .from(schema.movementItems)
        .where(eq(schema.movementItems.companyId, company.id));

      assert.equal(stockRow?.quantity, 4);
      assert.equal(lotRow?.currentQuantity, 4);
      assert.equal(receipts.length, 2);
      assert.equal(movements.length, 2);
      assert.equal(kardexRows.length, 2);
      assert.equal(movementItems.length, 2);
      assert.equal(
        movementItems.every((item) => item.unitCostCents === 1234),
        true
      );

      const [secondLot] = await db.insert(schema.lots).values({
        companyId,
        productId,
        variantId,
        warehouseId,
        lotNumber: `second-lot-${marker}`,
        initialQuantity: 0,
        currentQuantity: 0,
      }).returning();
      assert.ok(secondLot);
      const lotIds = [lot.id, secondLot.id];
      const completion = {
        idempotencyKey: `complete-${marker}`,
        items: lotIds.map((lotId, index) => ({
          purchaseOrderItemId: index === 0 ? sameOrder.id : sameOrder.id.toUpperCase(),
          quantity: 1,
          lotId,
        })),
      };
      const completedReceipt = await PurchaseOrdersService.receive(sameOrderId, completion, companyId, userId);
      const completedOrder = await PurchaseOrdersService.get(sameOrderId, companyId);
      assert.equal(completedOrder.status, PurchaseOrderStatus.RECEIVED);
      assert.equal(completedOrder.items[0]?.receivedQuantity, 5);
      assert.deepEqual(await PurchaseOrdersService.getLotsForOrder(sameOrderId, companyId), []);
      const [completedMovement] = await db.select().from(schema.movements)
        .where(eq(schema.movements.id, completedReceipt.movementId));
      assert.equal(completedMovement?.referenceNumber, `${completedOrder.number}/${completedReceipt.receipt.id}`);
      assert.notEqual(completedMovement?.referenceNumber, movements.find(({ id }) => id === retries[0]?.movementId)?.referenceNumber);
      const repeatedCompletion = await PurchaseOrdersService.receive(sameOrderId, completion, companyId, userId);
      assert.equal(repeatedCompletion.replayed, true);
      assert.equal(repeatedCompletion.movementId, completedReceipt.movementId);
      const historyOptions = { includeLots: true, includeMovements: true };
      const { receipts: history, hasNext } = await PurchaseOrdersService.getReceiptHistory(
        sameOrderId, companyId, 1, historyOptions
      );
      assert.equal(hasNext, false);
      assert.deepEqual(
        history.map(({ movementId }) => movementId),
        [completedReceipt.movementId, retries[0]?.movementId]
      );
      assert.deepEqual(new Map(history[0]?.items.map(({ lotNumber, quantity }) => [lotNumber, quantity])), new Map([
        [lot.lotNumber, 1], [secondLot.lotNumber, 1],
      ]));
      assert.equal(history[0]?.items.every(({ orderItemId }) => orderItemId === sameOrder.id), true);
      const limitedHistory = await PurchaseOrdersService.getReceiptHistory(sameOrderId, companyId, 1, {
        includeLots: false, includeMovements: false,
      });
      assert.deepEqual(limitedHistory.receipts, history.map((receipt) => ({
        ...receipt, movementId: null, items: receipt.items.map((item) => ({ ...item, lotNumber: null })),
      })));
      assert.deepEqual(
        await PurchaseOrdersService.getReceiptHistory(sameOrderId, otherCompany.id, 1, historyOptions),
        { receipts: [], hasNext: false }
      );
      await assert.rejects(
        PurchaseOrdersService.receive(
          sameOrderId,
          { ...completion, idempotencyKey: `after-completion-${marker}` },
          companyId,
          userId
        ),
        (error) => error instanceof ConflictError && /cerrada/.test(error.message)
      );
      assert.ok(stockRow);
      const [completedStock] = await db.select({ quantity: schema.stock.quantity })
        .from(schema.stock).where(eq(schema.stock.id, stockRow.id));
      const completedLots = await db.select({ id: schema.lots.id, quantity: schema.lots.currentQuantity })
        .from(schema.lots).where(inArray(schema.lots.id, lotIds));
      const completedEntries = await db.select({ lotId: schema.kardex.lotId, quantity: schema.kardex.entryQuantity })
        .from(schema.kardex).where(eq(schema.kardex.movementId, completedReceipt.movementId));
      assert.equal(completedStock?.quantity, 6);
      assert.deepEqual(new Map(completedLots.map((row) => [row.id, row.quantity])), new Map([
        [lot.id, 5], [secondLot.id, 1],
      ]));
      assert.equal(completedEntries.length, 2);
      assert.deepEqual(new Map(completedEntries.map((row) => [row.lotId, row.quantity])), new Map([
        [lot.id, 1], [secondLot.id, 1],
      ]));

      const [free, linked, replacement, racing, besideRacing, foreign] = await db.insert(schema.suppliers).values([
        ...["free", "linked", "replacement", "racing", "beside-racing"].map((name) => ({ companyId, name: `${name}-${marker}` })),
        { companyId: otherCompany.id, name: `foreign-${marker}` },
      ]).returning();
      assert.ok(free && linked && replacement && racing && besideRacing && foreign && supplier);
      assert.equal(await SuppliersService.getById(foreign.id, companyId), undefined);
      assert.equal(await SuppliersService.getById(randomUUID(), companyId), undefined);
      const [association] = await db.insert(schema.productSuppliers)
        .values({ companyId, productId, supplierId: linked.id }).returning();
      assert.ok(association);
      for (const protectedSupplier of [linked.id, supplierId]) {
        await assert.rejects(
          SuppliersService.deleteMany([free.id, protectedSupplier], companyId),
          (error) => error instanceof ConflictError && /desactivarlo/.test(error.message)
        );
      }
      await assert.rejects(SuppliersService.deleteMany([free.id, foreign.id], companyId), /no están disponibles/);
      assert.equal((await db.select().from(schema.suppliers).where(eq(schema.suppliers.id, free.id))).length, 1);
      assert.equal((await db.select().from(schema.productSuppliers).where(eq(schema.productSuppliers.id, association.id))).length, 1);
      assert.equal((await SuppliersService.deleteMany([free.id, free.id.toUpperCase()], companyId)).length, 1);

      const input = createPurchaseOrderSchema.parse({
        supplierId,
        warehouseId,
        items: [{ productId, variantId, orderedQuantity: 2, unitCostCents: 1234 }],
      });
      const pendingDraft = await PurchaseOrdersService.create(input, companyId, userId);
      const sentBeforeDeactivation = await PurchaseOrdersService.create(input, companyId, userId);
      await PurchaseOrdersService.send(sentBeforeDeactivation.id, companyId, sentBeforeDeactivation.updatedAt.toISOString());
      const [sentLine] = (await PurchaseOrdersService.get(sentBeforeDeactivation.id, companyId)).items;
      const [draftLine] = (await PurchaseOrdersService.get(pendingDraft.id, companyId)).items;
      assert.ok(sentLine && draftLine);
      await SuppliersService.update(supplierId, updateSupplierSchema.parse({ ...supplier, isActive: false }), companyId);
      const inactiveSupplier = await SuppliersService.getById(supplierId, companyId);
      assert.equal(inactiveSupplier?.name, supplier.name);
      assert.equal(inactiveSupplier?.isActive, false);
      await assert.rejects(PurchaseOrdersService.create(input, companyId, userId), /proveedor está inactivo/);
      const draftRevision = pendingDraft.updatedAt.toISOString();
      await assert.rejects(PurchaseOrdersService.update(pendingDraft.id, { ...input, notes: "rejected", expectedUpdatedAt: draftRevision }, companyId), /proveedor está inactivo/);
      await assert.rejects(PurchaseOrdersService.send(pendingDraft.id, companyId, draftRevision), /proveedor está inactivo/);
      const unchangedDraft = await PurchaseOrdersService.get(pendingDraft.id, companyId);
      assert.equal(unchangedDraft.status, PurchaseOrderStatus.DRAFT);
      assert.equal(unchangedDraft.items[0]?.id, draftLine.id);
      assert.equal(unchangedDraft.notes, pendingDraft.notes);
      assert.equal(unchangedDraft.supplierActive, false);
      const sentDetail = await PurchaseOrdersService.receive(sentBeforeDeactivation.id, {
        idempotencyKey: `inactive-supplier-${marker}`,
        items: [{ purchaseOrderItemId: sentLine.id, quantity: 1, lotId: lot.id }],
      }, companyId, userId);
      assert.ok(sentDetail.movementId);
      const partialAfterDeactivation = await PurchaseOrdersService.get(sentBeforeDeactivation.id, companyId);
      assert.equal(partialAfterDeactivation.status, PurchaseOrderStatus.PARTIAL);
      assert.equal(partialAfterDeactivation.supplierId, supplierId);
      const revisedDraft = await PurchaseOrdersService.update(pendingDraft.id, { ...input, supplierId: replacement.id, expectedUpdatedAt: draftRevision }, companyId);
      assert.equal((await PurchaseOrdersService.send(pendingDraft.id, companyId, revisedDraft.updatedAt.toISOString())).supplierId, replacement.id);

      const [createRace, deleteRace] = await Promise.allSettled([
        PurchaseOrdersService.create({ ...input, supplierId: racing.id }, companyId, userId),
        SuppliersService.deleteMany([racing.id, besideRacing.id], companyId),
      ]);
      assert.notEqual(createRace.status, deleteRace.status);
      const remainingSuppliers = await db.select({ id: schema.suppliers.id }).from(schema.suppliers)
        .where(inArray(schema.suppliers.id, [racing.id, besideRacing.id]));
      assert.equal(remainingSuppliers.length, createRace.status === "fulfilled" ? 2 : 0);

      const pagedOrder = await PurchaseOrdersService.create({
        ...input,
        supplierId: replacement.id,
        items: [{ productId, variantId, orderedQuantity: 21, unitCostCents: 1234 }],
      }, companyId, userId);
      await PurchaseOrdersService.send(pagedOrder.id, companyId, pagedOrder.updatedAt.toISOString());
      const [pagedLine] = (await PurchaseOrdersService.get(pagedOrder.id, companyId)).items;
      assert.ok(pagedLine);
      const receiptIds: string[] = [];
      for (let index = 0; index < 21; index++) {
        const accepted = await PurchaseOrdersService.receive(pagedOrder.id, {
          idempotencyKey: `paged-${marker}-${index}`,
          items: [{ purchaseOrderItemId: pagedLine.id, quantity: 1, lotId: lot.id }],
        }, companyId, userId);
        receiptIds.unshift(accepted.receipt.id);
      }
      const recent = await PurchaseOrdersService.getReceiptHistory(pagedOrder.id, companyId, 1, historyOptions);
      const older = await PurchaseOrdersService.getReceiptHistory(pagedOrder.id, companyId, 2, historyOptions);
      assert.equal(recent.hasNext, true);
      assert.equal(older.hasNext, false);
      assert.deepEqual(recent.receipts.map(({ id }) => id), receiptIds.slice(0, 20));
      assert.deepEqual(older.receipts.map(({ id }) => id), receiptIds.slice(20));

      const orderNumberPrefix = `Busca_%\\-${marker}`;
      const sameDate = new Date("2026-11-25T15:00:00.000Z");
      const listingOrders = await db
        .insert(schema.purchaseOrders)
        .values(Array.from({ length: 22 }, (_, index) => ({
          companyId,
          supplierId: replacement.id,
          number: `${orderNumberPrefix}-${index}`,
          status: index === 21 ? PurchaseOrderStatus.SENT : PurchaseOrderStatus.DRAFT,
          createdAt: sameDate,
        })))
        .returning();
      await db.insert(schema.purchaseOrders).values([
        { companyId, supplierId: replacement.id, number: `BuscaAX-${marker}-similar` },
        { companyId: otherCompany.id, supplierId: foreign.id, number: `${orderNumberPrefix}-ajena` },
      ]);

      const filters = purchaseOrdersSearchParamsCache.parse({
        q: ` ${orderNumberPrefix.toUpperCase()} `,
        status: "draft",
        page: "inválida",
      });
      assert.equal(filters.page, 1);
      const [firstListPage, secondListPage] = await Promise.all([
        PurchaseOrdersService.listPage(companyId, filters),
        PurchaseOrdersService.listPage(companyId, { ...filters, page: 2 }),
      ]);
      const expectedOrderIds = listingOrders
        .filter(({ status }) => status === PurchaseOrderStatus.DRAFT)
        .map(({ id }) => id).sort().reverse();
      assert.equal(firstListPage.hasNext, true);
      assert.equal(secondListPage.hasNext, false);
      assert.deepEqual(firstListPage.orders.map(({ id }) => id), expectedOrderIds.slice(0, 20));
      assert.deepEqual(secondListPage.orders.map(({ id }) => id), expectedOrderIds.slice(20));
      assert.ok(firstListPage.orders.every(({ supplierName }) => supplierName === replacement.name));

      const bySupplier = await PurchaseOrdersService.listPage(companyId, {
        q: replacement.name.toUpperCase(), status: PurchaseOrderStatus.SENT, page: 1, supplierId: null,
      });
      assert.deepEqual(
        bySupplier.orders.map(({ id }) => id).sort(),
        [pendingDraft.id, listingOrders[21]!.id].sort()
      );

      const [namesake] = await db.insert(schema.suppliers)
        .values({ companyId, name: replacement.name, isActive: false }).returning();
      assert.ok(namesake);
      const [namesakeOrder] = await db.insert(schema.purchaseOrders).values({
        companyId, supplierId: namesake.id, number: `${orderNumberPrefix}-homónima`,
      }).returning();
      assert.ok(namesakeOrder);
      const scoped = purchaseOrdersSearchParamsCache.parse({
        q: orderNumberPrefix, status: "draft", supplierId: replacement.id,
      });
      const [scopedFirst, scopedSecond, inactiveHistory] = await Promise.all([
        PurchaseOrdersService.listPage(companyId, scoped),
        PurchaseOrdersService.listPage(companyId, { ...scoped, page: 2 }),
        PurchaseOrdersService.listPage(companyId, { ...scoped, supplierId: namesake.id }),
      ]);
      assert.equal(scopedFirst.hasNext, true);
      assert.equal(scopedSecond.hasNext, false);
      assert.deepEqual(scopedFirst.orders.map(({ id }) => id), expectedOrderIds.slice(0, 20));
      assert.deepEqual(scopedSecond.orders.map(({ id }) => id), expectedOrderIds.slice(20));
      assert.deepEqual(inactiveHistory.orders.map(({ id }) => id), [namesakeOrder.id]);

      for (const unavailableId of [foreign.id, randomUUID(), "inválido", ""]) {
        const unavailable = purchaseOrdersSearchParamsCache.parse({ supplierId: unavailableId });
        assert.deepEqual(await PurchaseOrdersService.listPage(companyId, unavailable), { orders: [], hasNext: false });
      }

      const unvaluedPosition = { productId, variantId: unrelatedVariant.id };
      const unvaluedOrder = await PurchaseOrdersService.create({
        ...input,
        supplierId: replacement.id,
        items: [{ ...unvaluedPosition, orderedQuantity: 2, unitCostCents: 1234 }],
      }, companyId, userId);
      await PurchaseOrdersService.send(unvaluedOrder.id, companyId, unvaluedOrder.updatedAt.toISOString());
      const [unvaluedItem] = (await PurchaseOrdersService.get(unvaluedOrder.id, companyId)).items;
      assert.ok(unvaluedItem);
      await MovementsService.create({
        type: MovementType.ENTRY,
        reason: MovementReason.PURCHASE,
        warehouseDestinationId: warehouseId,
        items: [{ ...unvaluedPosition, lotId: unrelatedLot.id, quantity: 1 }],
      }, companyId, userId);
      await assert.rejects(PurchaseOrdersService.receive(unvaluedOrder.id, {
        idempotencyKey: `unvalued-${marker}`,
        items: [{ purchaseOrderItemId: unvaluedItem.id, lotId: unrelatedLot.id, quantity: 2 }],
      }, companyId, userId), (error) =>
        error instanceof ConflictError &&
        /destino.*sin valoración/.test(error.message) &&
        error.message.includes(unrelatedVariant.name)
      );
      assert.equal((await PurchaseOrdersService.get(unvaluedOrder.id, companyId)).items[0]?.receivedQuantity, 0);
      assert.deepEqual(await PurchaseOrdersService.getReceiptHistory(unvaluedOrder.id, companyId, 1, historyOptions), {
        receipts: [], hasNext: false,
      });
      const [unvaluedLot] = await db.select().from(schema.lots).where(eq(schema.lots.id, unrelatedLot.id));
      assert.equal(unvaluedLot?.currentQuantity, 1);

      await context.test("keeps purchase destinations when deleting warehouses and rejects an orphaned draft", async () => {
        const [destination, spare, racingDestination, besideRacingDestination] = await db.insert(schema.warehouses)
          .values(["destination", "spare", "racing", "beside-racing"].map((name) => ({
            companyId, name: `${name}-${marker}`,
          }))).returning();
        assert.ok(destination && spare && racingDestination && besideRacingDestination);
        const draftInput = { ...input, supplierId: replacement.id, warehouseId: destination.id };
        const assigned = await PurchaseOrdersService.create(draftInput, companyId, userId);
        await PurchaseOrdersService.send(assigned.id, companyId, assigned.updatedAt.toISOString());
        await assert.rejects(
          WarehousesService.deleteMany([spare.id, destination.id], companyId),
          (error) => error instanceof ConflictError && /órdenes de compra/.test(error.message)
        );
        assert.equal((await PurchaseOrdersService.get(assigned.id, companyId)).warehouseId, destination.id);
        await WarehousesService.delete(spare.id, companyId);

        const [createOrder, deleteWarehouses] = await Promise.allSettled([
          PurchaseOrdersService.create({ ...draftInput, warehouseId: racingDestination.id }, companyId, userId),
          WarehousesService.deleteMany([racingDestination.id, besideRacingDestination.id], companyId),
        ]);
        if (createOrder.status === "fulfilled") {
          assert.equal(deleteWarehouses.status, "rejected");
          assert.equal((await PurchaseOrdersService.get(createOrder.value.id, companyId)).warehouseId, racingDestination.id);
        } else {
          assert.equal(deleteWarehouses.status, "fulfilled");
          assert.match(createOrder.reason.message, /Proveedor o almacén no encontrado/);
        }

        const orphan = await PurchaseOrdersService.create(draftInput, companyId, userId);
        await db.update(schema.purchaseOrders).set({ warehouseId: null }).where(eq(schema.purchaseOrders.id, orphan.id));
        const orphanRevision = orphan.updatedAt.toISOString();
        await assert.rejects(PurchaseOrdersService.send(orphan.id, companyId, orphanRevision), /almacén de destino/);
        assert.equal((await PurchaseOrdersService.get(orphan.id, companyId)).status, PurchaseOrderStatus.DRAFT);
        const repaired = await PurchaseOrdersService.update(orphan.id, { ...draftInput, warehouseId, expectedUpdatedAt: orphanRevision }, companyId);
        assert.equal((await PurchaseOrdersService.send(orphan.id, companyId, repaired.updatedAt.toISOString())).warehouseId, warehouseId);

        await db.update(schema.purchaseOrders).set({ warehouseId: null }).where(eq(schema.purchaseOrders.id, sentBeforeDeactivation.id));
        const priorReceipt = { items: [{ purchaseOrderItemId: sentLine.id, quantity: 1, lotId: lot.id }] };
        assert.ok((await PurchaseOrdersService.receive(sentBeforeDeactivation.id, {
          ...priorReceipt, idempotencyKey: `inactive-supplier-${marker}`,
        }, companyId, userId)).replayed);
        await assert.rejects(PurchaseOrdersService.receive(sentBeforeDeactivation.id, {
          ...priorReceipt, idempotencyKey: `missing-destination-${marker}`,
        }, companyId, userId), (error) => error instanceof ConflictError && /almacén de destino/.test(error.message));
      });

      await context.test("only a sent order can receive at its inactive destination, even with discontinued items", async () => {
        const [closing] = await db.insert(schema.warehouses).values({
          companyId, name: `Closing ${marker}`,
        }).returning();
        const [plain] = await db.insert(schema.products).values({
          companyId, name: "Delivery test", sku: `delivery-${marker}`,
        }).returning();
        assert.ok(closing && plain);
        const [plainVariant] = await db.insert(schema.productVariants).values({
          companyId, productId: plain.id, name: "Standard", sku: `delivery-${marker}`,
        }).returning();
        assert.ok(plainVariant);
        const draftInput = {
          supplierId: replacement.id, warehouseId: closing.id,
          items: [{ productId: plain.id, variantId: plainVariant.id, orderedQuantity: 2, unitCostCents: 500 }],
        };
        const draft = await PurchaseOrdersService.create(draftInput, companyId, userId);
        const committed = await PurchaseOrdersService.create(draftInput, companyId, userId);
        await PurchaseOrdersService.send(committed.id, companyId, committed.updatedAt.toISOString());
        const [line] = (await PurchaseOrdersService.get(committed.id, companyId)).items;
        assert.ok(line);
        await WarehousesService.update(closing.id, { ...closing, isActive: false }, companyId);

        const inactive = (error: unknown) => error instanceof ConflictError && /destino.*inactivo/.test(error.message);
        const expectedUpdatedAt = draft.updatedAt.toISOString();
        await assert.rejects(PurchaseOrdersService.create(draftInput, companyId, userId), inactive);
        await assert.rejects(PurchaseOrdersService.update(draft.id, { ...draftInput, expectedUpdatedAt }, companyId), inactive);
        await assert.rejects(PurchaseOrdersService.send(draft.id, companyId, expectedUpdatedAt), inactive);
        const unchanged = await PurchaseOrdersService.get(draft.id, companyId);
        assert.equal(unchanged.status, PurchaseOrderStatus.DRAFT);
        assert.equal(unchanged.updatedAt.toISOString(), expectedUpdatedAt);
        assert.equal(unchanged.warehouseActive, false);
        const repaired = await PurchaseOrdersService.update(draft.id, {
          ...draftInput, warehouseId, expectedUpdatedAt,
        }, companyId);
        assert.equal(repaired.warehouseId, warehouseId);

        await db.update(schema.products).set({ isActive: false }).where(eq(schema.products.id, plain.id));
        await db.update(schema.productVariants).set({ isActive: false }).where(eq(schema.productVariants.id, plainVariant.id));
        const receipt = { idempotencyKey: `inactive-destination-${marker}`, items: [{ purchaseOrderItemId: line.id, quantity: 2 }] };
        assert.equal((await PurchaseOrdersService.receive(committed.id, receipt, companyId, userId)).replayed, false);
        assert.equal((await PurchaseOrdersService.receive(committed.id, receipt, companyId, userId)).replayed, true);
        const received = await PurchaseOrdersService.get(committed.id, companyId);
        assert.equal(received.status, PurchaseOrderStatus.RECEIVED);
        assert.equal(received.warehouseId, closing.id);
        assert.equal(received.items[0]?.receivedQuantity, 2);
      });

      await context.test("saving and sending a draft require active catalog references", async () => {
        const sku = `draft-catalog-${marker}`;
        const [catalogProduct] = await db.insert(schema.products).values({
          companyId, name: "Purchase draft catalog", sku,
        }).returning();
        assert.ok(catalogProduct);
        const [catalogVariant] = await db.insert(schema.productVariants).values({
          companyId, productId: catalogProduct.id, name: "Standard", sku,
        }).returning();
        assert.ok(catalogVariant);
        const input = createPurchaseOrderSchema.parse({
          supplierId: replacement.id,
          warehouseId,
          items: [{
            productId: catalogProduct.id.toUpperCase(),
            variantId: catalogVariant.id.toUpperCase(),
            orderedQuantity: 2,
            unitCostCents: 500,
          }],
        });
        const draft = await PurchaseOrdersService.create(input, companyId, userId);
        const expectedUpdatedAt = draft.updatedAt.toISOString();
        const initial = await PurchaseOrdersService.get(draft.id, companyId);
        const [line] = initial.items;
        assert.ok(line);

        const rejectsDraftChanges = async () => {
          const inactive = (error: unknown) =>
            error instanceof ConflictError && error.message.includes(catalogVariant.sku);
          await assert.rejects(PurchaseOrdersService.create(input, companyId, userId), inactive);
          await assert.rejects(
            PurchaseOrdersService.update(draft.id, { ...input, notes: "rejected", expectedUpdatedAt }, companyId),
            inactive
          );
          await assert.rejects(PurchaseOrdersService.send(draft.id, companyId, expectedUpdatedAt), inactive);
          const current = await PurchaseOrdersService.get(draft.id, companyId);
          assert.equal(current.updatedAt.toISOString(), expectedUpdatedAt);
          assert.equal(current.status, PurchaseOrderStatus.DRAFT);
          assert.equal(current.notes, initial.notes);
          assert.deepEqual(current.items, [{ ...line, catalogActive: false }]);
        };

        await db.update(schema.products).set({ isActive: false }).where(eq(schema.products.id, catalogProduct.id));
        await rejectsDraftChanges();
        await db.update(schema.products).set({ isActive: true }).where(eq(schema.products.id, catalogProduct.id));
        await db.update(schema.productVariants).set({ isActive: false }).where(eq(schema.productVariants.id, catalogVariant.id));
        await rejectsDraftChanges();

        await db.update(schema.purchaseOrderItems).set({ variantId: null }).where(eq(schema.purchaseOrderItems.id, line.id));
        await assert.rejects(PurchaseOrdersService.send(draft.id, companyId, expectedUpdatedAt), ConflictError);
        const repaired = await PurchaseOrdersService.update(draft.id, {
          ...input,
          expectedUpdatedAt,
          items: [{ productId, variantId, orderedQuantity: 2, unitCostCents: 500 }],
        }, companyId);
        const sent = await PurchaseOrdersService.send(repaired.id, companyId, repaired.updatedAt.toISOString());
        assert.equal(sent.status, PurchaseOrderStatus.SENT);
      });

      await context.test("receipt options distinguish today's lot from expired stock", async () => {
        const { StocksService } = await import("../src/models/stocks/mvc/service");
        const [tracked] = await db.insert(schema.products).values({
          companyId, name: "Expiry test", sku: `expiry-${marker}`, hasLots: true,
        }).returning();
        assert.ok(tracked);
        const [trackedVariant] = await db.insert(schema.productVariants).values({
          companyId, productId: tracked.id, name: "Standard", sku: `expiry-${marker}`,
        }).returning();
        assert.ok(trackedVariant);
        const position = { productId: tracked.id, variantId: trackedVariant.id, warehouseId };
        const today = limaCalendarDate();
        const yesterday = new Date(today.getTime() - 3_600_000);
        const [expired, expiresToday] = await db.insert(schema.lots).values([
          { ...position, companyId, lotNumber: "Earlier", initialQuantity: 0, currentQuantity: 0, expirationDate: yesterday },
          { ...position, companyId, lotNumber: "Today", initialQuantity: 0, currentQuantity: 0, expirationDate: today },
        ]).returning();
        assert.ok(expired && expiresToday);

        const order = await PurchaseOrdersService.create({
          supplierId: replacement.id, warehouseId,
          items: [{ productId: tracked.id, variantId: trackedVariant.id, orderedQuantity: 1, unitCostCents: 500 }],
        }, companyId, userId);
        await PurchaseOrdersService.send(order.id, companyId, order.updatedAt.toISOString());
        const [line] = (await PurchaseOrdersService.get(order.id, companyId)).items;
        assert.ok(line);
        const options = await PurchaseOrdersService.getLotsForOrder(order.id, companyId);
        assert.deepEqual(options.map(({ id, expirationDate, isExpired }) => ({ id, expirationDate, isExpired })), [
          { id: expired.id, expirationDate: yesterday, isExpired: true },
          { id: expiresToday.id, expirationDate: today, isExpired: false },
        ]);

        await PurchaseOrdersService.receive(order.id, {
          idempotencyKey: `expired-lot-${marker}`,
          items: [{ purchaseOrderItemId: line.id, quantity: 1, lotId: expired.id }],
        }, companyId, userId);
        const balance = await StocksService.getBalance(position, companyId);
        assert.equal(balance.quantity, 1);
        assert.equal(balance.transferableQuantity, 0);
      });

      await context.test("a receipt can correct a destination capacity conflict", async () => {
        const maximum = 2_147_483_647;
        const [capacityVariant] = await db.insert(schema.productVariants).values({
          companyId, productId, name: "Capacidad de recepción", sku: `capacity-${marker}`,
        }).returning();
        assert.ok(capacityVariant);
        const position = { productId, variantId: capacityVariant.id, warehouseId };
        const [capacityLot] = await db.insert(schema.lots).values({
          ...position, companyId, lotNumber: "RECEPCION-LIMITE", initialQuantity: 0, currentQuantity: 0,
        }).returning();
        assert.ok(capacityLot);
        await MovementsService.create({
          type: MovementType.ENTRY, reason: MovementReason.PURCHASE, warehouseDestinationId: warehouseId,
          items: [{ productId, variantId: capacityVariant.id, lotId: capacityLot.id, quantity: maximum - 1, unitCostCents: 5 }],
        }, companyId, userId);

        const order = await PurchaseOrdersService.create({
          supplierId: replacement.id, warehouseId,
          items: [{ productId, variantId: capacityVariant.id, orderedQuantity: 2, unitCostCents: 500 }],
        }, companyId, userId);
        await PurchaseOrdersService.send(order.id, companyId, order.updatedAt.toISOString());
        const [line] = (await PurchaseOrdersService.get(order.id, companyId)).items;
        assert.ok(line);
        const receive = (quantity: number) => PurchaseOrdersService.receive(order.id, {
          idempotencyKey: `capacity-${marker}`,
          items: [{ purchaseOrderItemId: line.id, quantity, lotId: capacityLot.id }],
        }, companyId, userId);
        await assert.rejects(receive(2), (error: unknown) => error instanceof ConflictError &&
          /1 unidad adicional/.test(error.message) && error.message.includes(capacityVariant.name));
        const unchanged = await PurchaseOrdersService.get(order.id, companyId);
        assert.equal(unchanged.status, PurchaseOrderStatus.SENT);
        assert.equal(unchanged.items[0]?.receivedQuantity, 0);
        const history = () => PurchaseOrdersService.getReceiptHistory(order.id, companyId, 1, {
          includeLots: true, includeMovements: true,
        });
        assert.equal((await history()).receipts.length, 0);
        const balance = () => db.select({ quantity: schema.stock.quantity }).from(schema.stock)
          .where(eq(schema.stock.variantId, capacityVariant.id));
        assert.deepEqual(await balance(), [{ quantity: maximum - 1 }]);

        assert.equal((await receive(1)).replayed, false);
        assert.equal((await receive(1)).replayed, true);
        assert.equal((await PurchaseOrdersService.get(order.id, companyId)).items[0]?.receivedQuantity, 1);
        assert.equal((await history()).receipts.length, 1);
        assert.deepEqual(await balance(), [{ quantity: maximum }]);
      });

      await context.test("a historical line without a variant rejects the receipt and permits a correction", async () => {
        const item = { productId, variantId, orderedQuantity: 2, unitCostCents: 500 };
        const order = await PurchaseOrdersService.create({
          supplierId: replacement.id, warehouseId, items: [item, item],
        }, companyId, userId);
        await PurchaseOrdersService.send(order.id, companyId, order.updatedAt.toISOString());
        const [valid, historical] = (await PurchaseOrdersService.get(order.id, companyId)).items;
        assert.ok(valid && historical);
        await db.update(schema.purchaseOrderItems).set({ variantId: null })
          .where(eq(schema.purchaseOrderItems.id, historical.id));

        const inventory = () => Promise.all([
          db.select({ quantity: schema.stock.quantity }).from(schema.stock)
            .where(and(eq(schema.stock.variantId, variantId), eq(schema.stock.warehouseId, warehouseId))),
          db.select({ quantity: schema.lots.currentQuantity }).from(schema.lots)
            .where(eq(schema.lots.id, lot.id)),
          db.select({ id: schema.kardex.id }).from(schema.kardex).where(eq(schema.kardex.variantId, variantId)),
        ]);
        const before = await inventory();
        const validReceiptLine = { purchaseOrderItemId: valid.id, quantity: 1, lotId: lot.id };
        await assert.rejects(PurchaseOrdersService.receive(order.id, {
          idempotencyKey: `historical-${marker}`,
          items: [validReceiptLine, { purchaseOrderItemId: historical.id, quantity: 1, lotId: null }],
        }, companyId, userId), (error: unknown) =>
          error instanceof ConflictError && /no tiene una variante asignada/.test(error.message));
        assert.deepEqual(await inventory(), before);
        const unchanged = await PurchaseOrdersService.get(order.id, companyId);
        assert.equal(unchanged.status, PurchaseOrderStatus.SENT);
        assert.ok(unchanged.items.every(({ receivedQuantity }) => receivedQuantity === 0));
        assert.deepEqual((await PurchaseOrdersService.getReceiptHistory(order.id, companyId, 1, historyOptions)).receipts, []);

        const result = await PurchaseOrdersService.receive(order.id, {
          idempotencyKey: `historical-corrected-${marker}`,
          items: [validReceiptLine],
        }, companyId, userId);
        assert.equal(result.replayed, false);
        const corrected = await PurchaseOrdersService.get(order.id, companyId);
        assert.equal(corrected.status, PurchaseOrderStatus.PARTIAL);
        assert.equal(corrected.items.find(({ id }) => id === valid.id)?.receivedQuantity, 1);
        assert.equal(corrected.items.find(({ id }) => id === historical.id)?.receivedQuantity, 0);
      });

      await context.test("order detail keeps balances, lot options and history together during a concurrent receipt", async () => {
        const draft = await PurchaseOrdersService.create({
          supplierId: replacement.id, warehouseId,
          items: [{ productId, variantId, orderedQuantity: 2, unitCostCents: 500 }],
        }, companyId, userId);
        await PurchaseOrdersService.send(draft.id, companyId, draft.updatedAt.toISOString());
        const [line] = (await PurchaseOrdersService.get(draft.id, companyId)).items;
        assert.ok(line);
        const receive = () => PurchaseOrdersService.receive(draft.id, {
          idempotencyKey: randomUUID(),
          items: [{ purchaseOrderItemId: line.id, quantity: 1, lotId: lot.id }],
        }, companyId, userId);
        const first = await receive();
        const options = { ...historyOptions, canReceive: true, receiptPage: 1 };

        let restoreQuery: (() => void) | undefined;
        let lastReceiptId: string | undefined;
        // Finish the order on a second connection after the detail reads its pending balance.
        const completeBeforeLots = (connection: PoolClient) => {
          const query = connection.query;
          restoreQuery = () => { connection.query = query; };
          connection.query = ((...args: unknown[]) => {
            const [statement] = args;
            const execute = () => Reflect.apply(query, connection, args);
            if (!statement || typeof statement !== "object" || !("text" in statement) ||
              typeof statement.text !== "string" || !statement.text.includes('from "lots" inner join "purchase_orders"')) {
              return execute();
            }
            return receive().then(({ receipt }) => {
              lastReceiptId = receipt.id;
              return execute();
            });
          }) as typeof query;
        };
        db.$client.once("acquire", completeBeforeLots);
        try {
          const detail = await PurchaseOrdersService.getDetail(draft.id, companyId, options);
          assert.ok(lastReceiptId, "A concurrent receipt must finish before lot options are read");
          assert.equal(detail.order.status, PurchaseOrderStatus.PARTIAL);
          assert.equal(detail.order.items[0]?.receivedQuantity, 1);
          assert.ok(detail.lots.some(({ id }) => id === lot.id));
          assert.deepEqual(detail.history?.receipts.map(({ id }) => id), [first.receipt.id]);
        } finally {
          db.$client.off("acquire", completeBeforeLots);
          restoreQuery?.();
        }

        const latest = await PurchaseOrdersService.getDetail(draft.id, companyId, options);
        assert.equal(latest.order.status, PurchaseOrderStatus.RECEIVED);
        assert.equal(latest.order.items[0]?.receivedQuantity, 2);
        assert.deepEqual(latest.lots, []);
        assert.deepEqual(latest.history?.receipts.map(({ id }) => id), [lastReceiptId, first.receipt.id]);
        await assert.rejects(PurchaseOrdersService.getDetail(draft.id, otherCompany.id, options), /Orden de compra no encontrada/);
      });
    } finally {
      await integrationDb?.$client.end();
      await client.end();
    }
  }
);
