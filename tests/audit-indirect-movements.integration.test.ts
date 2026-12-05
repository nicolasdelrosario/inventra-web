import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import test from "node:test";

const databaseUrl = process.env.TEST_AUDIT_MOVEMENTS_DATABASE_URL;

test("indirect stock adjustments and purchase receipts audit atomically without duplicating kardex", {
  skip: !databaseUrl ? "Set TEST_AUDIT_MOVEMENTS_DATABASE_URL to a disposable loopback PostgreSQL database named audit_movements_test" : false,
}, async () => {
  const url = new URL(databaseUrl!);
  assert.ok(["127.0.0.1", "localhost", "::1"].includes(url.hostname));
  assert.equal(url.pathname, "/audit_movements_test");
  assert.equal(process.env.INTEGRATION_ALLOW_SCHEMA_RESET, "1");
  Object.assign(process.env, { NODE_ENV: "test", DATABASE_URL: databaseUrl, JWT_SECRET: "audit-movements-test-only-secret", NEXT_PUBLIC_API_URL: "http://localhost:3000" });
  const { Client } = await import("pg");
  const client = new Client({ connectionString: databaseUrl });
  await client.connect();
  let appDb: (typeof import("../src/server/db"))["db"] | undefined;
  const marker = randomUUID();
  try {
    assert.equal((await client.query("select count(*)::int count from information_schema.tables where table_schema='public' and table_type='BASE TABLE'")).rows[0].count, 0);
    const ddl = execFileSync("./node_modules/.bin/drizzle-kit", ["export", "--dialect", "postgresql", "--schema", "./src/server/db/schema.ts"], { encoding: "utf8", env: process.env });
    await client.query(ddl);
    const [{ db }, schema, { StocksService }, { PurchaseOrdersService }, { createPurchaseOrderSchema }, { getAuditEvents }, { UserRole }] = await Promise.all([
      import("../src/server/db"), import("../src/server/db/schema"), import("../src/models/stocks/mvc/service"),
      import("../src/models/purchase-orders/mvc/service"), import("../src/models/purchase-orders/schemas"),
      import("../src/models/audit/queries"), import("../src/core/constants"),
    ]);
    appDb = db;
    const [company] = await db.insert(schema.companies).values({ name: marker, country: "PE" }).returning();
    const [foreignCompany] = await db.insert(schema.companies).values({ name: `${marker}-foreign`, country: "PE" }).returning();
    const [user] = await db.insert(schema.users).values({ name: marker, paternalLastName: "Test", maternalLastName: "Actor", email: `${marker}@test.invalid`, password: "not-authenticatable" }).returning();
    assert.ok(company && foreignCompany && user);
    const [warehouse] = await db.insert(schema.warehouses).values({ companyId: company.id, name: marker }).returning();
    const [supplier] = await db.insert(schema.suppliers).values({ companyId: company.id, name: marker }).returning();
    const [product] = await db.insert(schema.products).values({ companyId: company.id, name: marker, sku: marker, hasLots: false }).returning();
    assert.ok(warehouse && supplier && product);
    const [variant] = await db.insert(schema.productVariants).values({ companyId: company.id, productId: product.id, name: marker, sku: `${marker}-variant`, costPriceCents: 100 }).returning();
    assert.ok(variant);

    await client.query("CREATE FUNCTION reject_movement_audit() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.entity_type='movements' THEN RAISE EXCEPTION 'audit unavailable'; END IF; RETURN NEW; END $$");
    await client.query("CREATE TRIGGER reject_movement_audit BEFORE INSERT ON audit_events FOR EACH ROW EXECUTE FUNCTION reject_movement_audit()");
    await assert.rejects(StocksService.adjust({ productId: product.id, variantId: variant.id, warehouseId: warehouse.id, quantity: 5, reservedQuantity: 0 }, company.id, user.id), (error) => String((error as Error).cause).includes("audit unavailable"));
    assert.equal((await client.query("select count(*)::int count from movements where company_id=$1", [company.id])).rows[0].count, 0);
    assert.equal((await client.query("select count(*)::int count from kardex where company_id=$1", [company.id])).rows[0].count, 0);
    assert.equal((await client.query("select count(*)::int count from stock where company_id=$1 and product_id=$2", [company.id, product.id])).rows[0].count, 0);
    await client.query("DROP TRIGGER reject_movement_audit ON audit_events");

    const position = { productId: product.id, variantId: variant.id, warehouseId: warehouse.id };
    const stock = await StocksService.adjust({ ...position, quantity: 5, reservedQuantity: 0 }, company.id, user.id);
    const result = await client.query("select m.id, m.responsible_user_id, m.reason, count(distinct k.id)::int kardex_count, count(distinct a.id)::int audit_count from movements m left join kardex k on k.movement_id=m.id left join audit_events a on a.entity_id=m.id and a.entity_type='movements' where m.company_id=$1 group by m.id", [company.id]);
    assert.equal(result.rows.length, 1);
    assert.deepEqual(result.rows[0], { id: result.rows[0].id, responsible_user_id: user.id, reason: "adjustment", kardex_count: 1, audit_count: 1 });
    const adjustmentId = result.rows[0].id;
    const adjustmentAudit = (await client.query("select actor_type, actor_id, action, before_data, after_data, created_at from audit_events where entity_id=$1", [adjustmentId])).rows[0];
    assert.equal(adjustmentAudit.actor_type, "user");
    assert.equal(adjustmentAudit.actor_id, user.id);
    assert.equal(adjustmentAudit.action, "create");
    assert.equal(adjustmentAudit.before_data, null);
    assert.ok(adjustmentAudit.after_data && adjustmentAudit.created_at instanceof Date);
    assert.equal((await client.query("select count(*)::int count from audit_events where company_id=$1 and entity_type='movements'", [foreignCompany.id])).rows[0].count, 0);

    await client.query("CREATE FUNCTION reject_reserve_audit() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.entity_type='stock' THEN RAISE EXCEPTION 'reserve audit unavailable'; END IF; RETURN NEW; END $$");
    await client.query("CREATE TRIGGER reject_reserve_audit BEFORE INSERT ON audit_events FOR EACH ROW EXECUTE FUNCTION reject_reserve_audit()");
    for (const quantity of [5, 6]) {
      await assert.rejects(
        StocksService.adjust({ ...position, quantity, reservedQuantity: 1 }, company.id, user.id),
        (error) => String((error as Error).cause).includes("reserve audit unavailable")
      );
    }
    await client.query("DROP TRIGGER reject_reserve_audit ON audit_events");
    assert.deepEqual(await StocksService.getBalance(position, company.id), {
      quantity: 5, reservedQuantity: 0, hasLots: false, transferableQuantity: 5,
    });
    assert.deepEqual((await client.query("select (select count(*)::int from movements where company_id=$1) movements, (select count(*)::int from kardex where company_id=$1) kardex, (select count(*)::int from audit_events where company_id=$1) audit_events", [company.id])).rows[0], {
      movements: 1, kardex: 1, audit_events: 1,
    });

    const reserveInput = { ...position, quantity: 5, reservedQuantity: 1 };
    await StocksService.adjust(reserveInput, company.id, user.id);
    await StocksService.adjust(reserveInput, company.id, user.id);
    const reserveFilter = { entity: "stock", record: stock.id } as const;
    const reserveOnly = (await getAuditEvents(UserRole.ADMIN, company.id, undefined, "next", reserveFilter)).rows;
    assert.equal(reserveOnly.length, 1);
    assert.equal(reserveOnly[0]?.actorId, user.id);
    assert.equal(reserveOnly[0]?.action, "update");
    assert.equal(reserveOnly[0]?.recordAvailable, true);
    assert.deepEqual(reserveOnly[0]?.beforeData, { ...position, id: stock.id, quantity: 5, reservedQuantity: 0 });
    assert.deepEqual(reserveOnly[0]?.afterData, { ...position, id: stock.id, quantity: 5, reservedQuantity: 1 });
    assert.deepEqual((await getAuditEvents(UserRole.ADMIN, foreignCompany.id, undefined, "next", reserveFilter)).rows, []);
    await assert.rejects(getAuditEvents(UserRole.VIEWER, company.id, undefined, "next", reserveFilter), /No autorizado/);

    const [receiptProduct] = await db.insert(schema.products).values({ companyId: company.id, name: `${marker}-receipt`, sku: `${marker}-receipt`, hasLots: false }).returning();
    assert.ok(receiptProduct);
    const [receiptVariant] = await db.insert(schema.productVariants).values({ companyId: company.id, productId: receiptProduct.id, name: `${marker}-receipt`, sku: `${marker}-receipt-variant`, costPriceCents: 100 }).returning();
    assert.ok(receiptVariant);
    const order = await PurchaseOrdersService.create(createPurchaseOrderSchema.parse({ supplierId: supplier.id, warehouseId: warehouse.id, items: [{ productId: receiptProduct.id, variantId: receiptVariant.id, orderedQuantity: 2, unitCostCents: 100 }] }), company.id, user.id);
    await PurchaseOrdersService.send(order.id, company.id, order.updatedAt.toISOString());
    const [orderItem] = await db.select().from(schema.purchaseOrderItems).where((await import("drizzle-orm")).eq(schema.purchaseOrderItems.purchaseOrderId, order.id));
    assert.ok(orderItem);
    const receive = { idempotencyKey: `audit-${marker}`, items: [{ purchaseOrderItemId: orderItem.id, quantity: 2 }] };
    await client.query("CREATE TRIGGER reject_movement_audit BEFORE INSERT ON audit_events FOR EACH ROW EXECUTE FUNCTION reject_movement_audit()");
    await assert.rejects(PurchaseOrdersService.receive(order.id, receive, company.id, user.id), (error) => String((error as Error).cause).includes("audit unavailable"));
    assert.equal((await client.query("select received_quantity from purchase_order_items where id=$1", [orderItem.id])).rows[0].received_quantity, 0);
    assert.equal((await client.query("select count(*)::int count from purchase_order_receipts where purchase_order_id=$1", [order.id])).rows[0].count, 0);
    assert.equal((await client.query("select count(*)::int count from movements where company_id=$1", [company.id])).rows[0].count, 1);
    await client.query("DROP TRIGGER reject_movement_audit ON audit_events");

    const received = await PurchaseOrdersService.receive(order.id, receive, company.id, user.id);
    const receiptAudit = await client.query("select actor_type, actor_id, action, entity_type, entity_id, before_data, after_data, created_at from audit_events where entity_id=$1", [received.movementId]);
    assert.equal(receiptAudit.rows[0].actor_type, "user");
    assert.equal(receiptAudit.rows[0].actor_id, user.id);
    assert.equal(receiptAudit.rows[0].action, "create");
    assert.equal(receiptAudit.rows[0].entity_type, "movements");
    assert.equal(receiptAudit.rows[0].entity_id, received.movementId);
    assert.equal(receiptAudit.rows[0].before_data, null);
    assert.ok(receiptAudit.rows[0].after_data && receiptAudit.rows[0].created_at instanceof Date);
    const totals = await client.query("select (select count(*)::int from movements where company_id=$1) movements, (select count(*)::int from audit_events where company_id=$1 and entity_type='movements') audit_events, (select count(*)::int from kardex where company_id=$1) kardex", [company.id]);
    assert.deepEqual(totals.rows[0], { movements: 2, audit_events: 2, kardex: 2 });
    assert.equal((await db.select().from(schema.auditEvents).where((await import("drizzle-orm")).eq(schema.auditEvents.companyId, foreignCompany.id))).length, 0);

    await StocksService.adjust({ ...position, quantity: 6, reservedQuantity: 2 }, company.id, user.id);
    const mixed = (await getAuditEvents(UserRole.ADMIN, company.id, undefined, "next", reserveFilter)).rows;
    assert.equal(mixed.length, 2);
    assert.deepEqual(mixed[0]?.beforeData, { ...position, id: stock.id, quantity: 5, reservedQuantity: 1 });
    assert.deepEqual(mixed[0]?.afterData, { ...position, id: stock.id, quantity: 6, reservedQuantity: 2 });
    assert.deepEqual((await client.query("select (select count(*)::int from movements where company_id=$1) movements, (select count(*)::int from kardex where company_id=$1) kardex, (select count(*)::int from audit_events where company_id=$1) audit_events", [company.id])).rows[0], {
      movements: 3, kardex: 3, audit_events: 5,
    });

    const adjustment = {
      ...position,
      idempotencyKey: randomUUID(),
      expectedBalance: { quantity: 6, reservedQuantity: 2 },
      quantity: 8,
      reservedQuantity: 3,
    };
    await Promise.all([
      StocksService.confirmAdjustment(adjustment, company.id, user.id),
      StocksService.confirmAdjustment(adjustment, company.id, user.id),
    ]);
    await assert.rejects(
      StocksService.confirmAdjustment({ ...adjustment, quantity: 9 }, company.id, user.id),
      /ajuste con otros datos/
    );
    const reservation = {
      ...adjustment,
      idempotencyKey: randomUUID(),
      expectedBalance: { quantity: 8, reservedQuantity: 3 },
      reservedQuantity: 4,
    };
    await StocksService.confirmAdjustment(reservation, company.id, user.id);
    await StocksService.confirmAdjustment(reservation, company.id, user.id);
    assert.deepEqual((await client.query("select (select count(*)::int from movements where company_id=$1) movements, (select count(*)::int from kardex where company_id=$1) kardex, (select count(*)::int from audit_events where company_id=$1) audit_events", [company.id])).rows[0], {
      movements: 4, kardex: 4, audit_events: 8,
    });
    assert.equal((await StocksService.getBalance(position, company.id)).reservedQuantity, 4);
    await StocksService.adjust({ ...position, quantity: 6, reservedQuantity: 2 }, company.id, user.id);
    const afterLaterAdjustment = await StocksService.getBalance(position, company.id);
    await StocksService.confirmAdjustment(adjustment, company.id, user.id);
    assert.deepEqual(await StocksService.getBalance(position, company.id), afterLaterAdjustment);
    assert.equal((await client.query("select count(*)::int as count from stock_adjustment_requests where company_id=$1", [company.id])).rows[0].count, 2);
  } finally {
    if (appDb) {
      await client.query("DROP TRIGGER IF EXISTS reject_movement_audit ON audit_events");
      await client.query("DROP FUNCTION IF EXISTS reject_movement_audit()");
      await client.query("DROP TRIGGER IF EXISTS reject_reserve_audit ON audit_events");
      await client.query("DROP FUNCTION IF EXISTS reject_reserve_audit()");
      await client.query("delete from audit_events where company_id in (select id from companies where name like $1)", [`${marker}%`]);
      await client.query("delete from companies where name like $1", [`${marker}%`]);
      await client.query("delete from users where email=$1", [`${marker}@test.invalid`]);
      await appDb.$client.end();
    }
    await client.end();
  }
});
