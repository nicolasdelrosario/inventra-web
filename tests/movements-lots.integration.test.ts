import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { setTimeout as wait } from "node:timers/promises";

import { eq, sql } from "drizzle-orm";

import { ConflictError } from "../src/core/errors";
import { MovementCatalogConflictError } from "../src/models/movements/catalog-conflict";

const databaseUrl = process.env.TEST_MOVEMENTS_LOTS_DATABASE_URL;

test("movement lot allocation is FEFO/FIFO, atomic on shortage, transferable and serialized", {
  skip: !databaseUrl
    ? "Set TEST_MOVEMENTS_LOTS_DATABASE_URL to a disposable loopback PostgreSQL database named movements_lots_test"
    : false,
}, async (context) => {
  const target = new URL(databaseUrl!);
  assert.ok(["127.0.0.1", "localhost", "::1"].includes(target.hostname));
  assert.equal(target.pathname, "/movements_lots_test");
  assert.equal(process.env.INTEGRATION_ALLOW_SCHEMA_RESET, "1");
  Object.assign(process.env, {
    NODE_ENV: "test",
    DATABASE_URL: databaseUrl,
    JWT_SECRET: "movement-lots-integration-test-only",
    NEXT_PUBLIC_API_URL: "http://localhost:3000",
  });

  const { Client } = await import("pg");
  const client = new Client({ connectionString: databaseUrl });
  await client.connect();
  let appDb: { $client: { end: () => Promise<void> } } | undefined;
  const marker = randomUUID();
  try {
    const existingTables = await client.query(
      "select table_name from information_schema.tables where table_schema='public' and table_type='BASE TABLE'"
    );
    if (existingTables.rowCount === 0) {
      const ddl = execFileSync("./node_modules/.bin/drizzle-kit", ["export", "--dialect", "postgresql", "--schema", "./src/server/db/schema.ts"], {
        encoding: "utf8",
        env: process.env,
      });
      await client.query(ddl);
    } else {
      const tableNames = new Set(existingTables.rows.map((row: { table_name: string }) => row.table_name));
      for (const tableName of ["users", "companies", "memberships", "products", "product_variants", "warehouses", "lots", "stock", "movements", "movement_items", "kardex", "audit_events"]) {
        assert.ok(tableNames.has(tableName), `existing database is not the Inventra test schema: missing ${tableName}`);
      }
    }

    const [{ db }, schema, { MovementsService }, { MovementReason, MovementType, UserRole }, { StocksService }, { LotsService }, { stockSearchParamsCache }, { ProductsService }] = await Promise.all([
      import("../src/server/db"),
      import("../src/server/db/schema"),
      import("../src/models/movements/mvc/service"),
      import("../src/core/constants"),
      import("../src/models/stocks/mvc/service"),
      import("../src/models/lots/mvc/service"),
      import("../src/models/stocks/schemas"),
      import("../src/models/products/mvc/service"),
    ]);
    appDb = db;

    const [company] = await db.insert(schema.companies).values({ name: marker, country: "PE" }).returning();
    const [user] = await db.insert(schema.users).values({
      name: marker,
      paternalLastName: "Test",
      maternalLastName: "Actor",
      email: `${marker}@test.invalid`,
      password: "not-authenticatable",
    }).returning();
    assert.ok(company && user);
    await db.insert(schema.memberships).values({ companyId: company.id, userId: user.id, role: UserRole.ADMIN });
    const [origin, destination] = await db.insert(schema.warehouses).values([
      { companyId: company.id, name: `${marker}-origin` },
      { companyId: company.id, name: `${marker}-destination` },
    ]).returning();
    const [product] = await db.insert(schema.products).values({
      companyId: company.id,
      name: marker,
      sku: marker,
      hasLots: true,
    }).returning();
    assert.ok(origin && destination && product);
    const [variant] = await db.insert(schema.productVariants).values({
      companyId: company.id,
      productId: product.id,
      name: marker,
      sku: `${marker}-variant`,
      costPriceCents: 100,
    }).returning();
    assert.ok(variant);

    const addLot = async (lotNumber: string, quantity: number, expirationDate: Date | null, createdAt: Date, variantId = variant.id) => {
      const [lot] = await db.insert(schema.lots).values({
        companyId: company.id,
        productId: product.id,
        variantId,
        warehouseId: origin.id,
        lotNumber,
        initialQuantity: 0,
        currentQuantity: 0,
        expirationDate,
        createdAt,
        updatedAt: createdAt,
      }).returning();
      assert.ok(lot);
      if (quantity > 0) {
        await MovementsService.create({
          type: MovementType.ENTRY,
          reason: MovementReason.PURCHASE,
          warehouseDestinationId: origin.id,
          items: [{ productId: product.id, variantId, lotId: lot.id, quantity, unitCostCents: 1 }],
        }, company.id, user.id);
      }
      return lot;
    };
    const now = Date.now();
    const todayInLima = new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Lima",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date(now));
    const expirationOnDayOffset = (offset: number) => {
      const date = new Date(`${todayInLima}T00:00:00.000Z`);
      date.setUTCDate(date.getUTCDate() + offset);
      return date;
    };
    const expired = await addLot("expired", 7, expirationOnDayOffset(-1), new Date(now - 5_000));
    await addLot("today", 2, expirationOnDayOffset(0), new Date(now - 4_000));
    await addLot("later", 4, expirationOnDayOffset(20), new Date(now - 3_000));
    await addLot("undated-old", 2, null, new Date(now - 2_000));
    await addLot("undated-new", 3, null, new Date(now - 1_000));

    const location = { productId: product.id, variantId: variant.id, warehouseId: origin.id };
    const snapshot = async () => (await client.query(`
      select
        (select count(*) from movements where company_id = $1) as movements,
        (select count(*) from movement_items where company_id = $1) as items,
        (select count(*) from movement_requests where company_id = $1) as requests,
        (select count(*) from kardex where company_id = $1) as kardex,
        (select quantity from stock where variant_id = $2 and warehouse_id = $3) as stock,
        (select reserved_quantity from stock where variant_id = $2 and warehouse_id = $3) as reserved,
        (select current_quantity from lots where id = $4) as lot
    `, [company.id, variant.id, origin.id, expired.id])).rows[0];
    const beforeInvalidWarehouses = await snapshot();
    const movementLocation = {
      warehouseOriginId: origin.id,
      warehouseDestinationId: origin.id,
      items: [{ productId: product.id, variantId: variant.id, lotId: expired.id, quantity: 1 }],
    };
    for (const [type, reason, error] of [
      [MovementType.ENTRY, MovementReason.PURCHASE, /Una entrada solo admite almacén destino/],
      [MovementType.EXIT, MovementReason.SALE, /Una salida solo admite almacén origen/],
      [MovementType.TRANSFER, MovementReason.MANUAL, /El almacén destino debe ser distinto del origen/],
    ] as const) {
      await assert.rejects(
        MovementsService.create({ type, reason, ...movementLocation }, company.id, user.id),
        error
      );
    }
    assert.deepEqual(await snapshot(), beforeInvalidWarehouses);

    const empty = await addLot("empty", 0, null, new Date(now));
    const entryOptions = await MovementsService.getLotOptions({ ...location, type: MovementType.ENTRY }, company.id);
    assert.equal(entryOptions.find(({ id }) => id === empty.id)?.currentQuantity, 0);
    assert.equal(entryOptions.find(({ id }) => id === expired.id)?.isExpired, true);
    assert.deepEqual(entryOptions.find(({ id }) => id === expired.id)?.expirationDate, expired.expirationDate);
    assert.equal(entryOptions.find(({ lotNumber }) => lotNumber === "today")?.isExpired, false);
    const exitOptions = await MovementsService.getLotOptions({ ...location, type: MovementType.EXIT }, company.id);
    assert.ok(!exitOptions.some(({ id }) => id === empty.id));
    assert.ok(exitOptions.some(({ id }) => id === expired.id));
    const [otherCompany] = await db.insert(schema.companies).values({ name: `${marker}-another`, country: "PE" }).returning();
    assert.ok(otherCompany);
    assert.deepEqual(await MovementsService.getLotOptions({ ...location, type: MovementType.ENTRY }, otherCompany.id), []);
    assert.deepEqual(await MovementsService.getLotOptions({ ...location, warehouseId: destination.id, type: MovementType.ENTRY }, company.id), []);

    const [foreignLot] = await db.insert(schema.lots).values({
      ...location, companyId: otherCompany.id, lotNumber: "foreign-balance", initialQuantity: 20, currentQuantity: 20,
    }).returning();
    assert.ok(foreignLot);
    try {
      const balance = await StocksService.getBalance(location, company.id);
      const stockQuery = stockSearchParamsCache.parse({ variantId: variant.id });
      const [listed] = (await StocksService.getAll(stockQuery, company.id)).data;
      assert.ok(listed);
      assert.equal(balance.quantity, 18);
      assert.equal(balance.transferableQuantity, 11);
      assert.equal(listed.available, balance.transferableQuantity);
      await client.query("update stock set reserved_quantity=10 where id=$1", [listed.id]);
      const [reserved] = (await StocksService.getAll(stockQuery, company.id)).data;
      assert.equal(reserved?.reservedQuantity, 10);
      assert.equal(reserved?.available, 8);
      assert.equal((await StocksService.getBalance(location, company.id)).transferableQuantity, 8);
      await client.query("update stock set reserved_quantity=0 where id=$1", [listed.id]);
    } finally {
      await client.query("delete from lots where id=$1 and company_id=$2", [foreignLot.id, otherCompany.id]);
    }

    const exit = (quantity: number) => MovementsService.create({
      type: MovementType.EXIT,
      reason: MovementReason.SALE,
      warehouseOriginId: origin.id,
      items: [{ productId: product.id, variantId: variant.id, lotId: null, quantity, unitCostCents: 0 }],
    }, company.id, user.id);

    await exit(3);
    const firstAllocation = await client.query(
      "select l.lot_number, mi.quantity from movement_items mi join lots l on l.id=mi.lot_id where mi.movement_id=(select id from movements where company_id=$1 and type='exit' order by created_at desc limit 1) order by l.expiration_date nulls last, l.created_at, l.id",
      [company.id]
    );
    assert.deepEqual(firstAllocation.rows, [
      { lot_number: "today", quantity: 2 },
      { lot_number: "later", quantity: 1 },
    ]);

    await exit(7);
    const secondAllocation = await client.query(
      "select l.lot_number, mi.quantity from movement_items mi join lots l on l.id=mi.lot_id where mi.movement_id=(select id from movements where company_id=$1 and type='exit' order by created_at desc limit 1) order by l.expiration_date nulls last, l.created_at, l.id",
      [company.id]
    );
    assert.deepEqual(secondAllocation.rows, [
      { lot_number: "later", quantity: 3 },
      { lot_number: "undated-old", quantity: 2 },
      { lot_number: "undated-new", quantity: 2 },
    ]);
    const [expiredLot] = await db.select().from(schema.lots).where((await import("drizzle-orm")).eq(schema.lots.id, expired.id));
    assert.equal(expiredLot?.currentQuantity, 7);

    const transferable = await addLot("transfer", 3, expirationOnDayOffset(5), new Date(now));
    const beforeTransferValue = (await client.query(
      "select coalesce(sum(balance_value_cents),0)::int value from (select distinct on(company_id,product_id,variant_id,warehouse_id) company_id,product_id,variant_id,warehouse_id,balance_value_cents from kardex where company_id=$1 order by company_id,product_id,variant_id,warehouse_id,sequence desc) current_balances",
      [company.id]
    )).rows[0].value;
    const transfer = await MovementsService.create({
      type: MovementType.TRANSFER,
      reason: MovementReason.MANUAL,
      warehouseOriginId: origin.id,
      warehouseDestinationId: destination.id,
      items: [{ productId: product.id, variantId: variant.id, lotId: null, quantity: 2, unitCostCents: 0 }],
    }, company.id, user.id);
    const destinationLot = await client.query(
      "select id,current_quantity from lots where company_id=$1 and warehouse_id=$2 and lot_number=$3",
      [company.id, destination.id, transferable.lotNumber]
    );
    assert.equal(destinationLot.rowCount, 1);
    assert.equal(destinationLot.rows[0].current_quantity, 2);
    const transferKardex = await client.query("select count(*)::int count from kardex where movement_id=$1", [transfer.id]);
    assert.equal(transferKardex.rows[0].count, 2);
    const afterTransferValue = (await client.query(
      "select coalesce(sum(balance_value_cents),0)::int value from (select distinct on(company_id,product_id,variant_id,warehouse_id) company_id,product_id,variant_id,warehouse_id,balance_value_cents from kardex where company_id=$1 order by company_id,product_id,variant_id,warehouse_id,sequence desc) current_balances",
      [company.id]
    )).rows[0].value;
    assert.equal(afterTransferValue, beforeTransferValue);

    const stockSort = (desc: boolean) => JSON.stringify([{ id: "available", desc }]);
    const stockPage = (page: number, desc = false) => StocksService.getAll(
      stockSearchParamsCache.parse({ variantId: variant.id, page: String(page), perPage: "1", sort: stockSort(desc) }),
      company.id
    );
    const firstPage = await stockPage(1);
    const secondPage = await stockPage(2);
    const tiedRows = [...firstPage.data, ...secondPage.data];
    assert.equal(firstPage.pageCount, 2);
    assert.deepEqual(tiedRows.map(({ available }) => available), [2, 2]);
    assert.deepEqual(tiedRows.map(({ id }) => id), tiedRows.map(({ id }) => id).sort());

    const source = tiedRows.find(({ warehouseId }) => warehouseId === origin.id);
    assert.ok(source);
    await client.query("update stock set reserved_quantity=$1 where id=$2", [source.quantity - 1, source.id]);
    assert.deepEqual(await StocksService.getProductBalance(product.id, company.id), {
      quantity: tiedRows.reduce((total, row) => total + row.quantity, 0),
      reservedQuantity: source.quantity - 1,
      transferableQuantity: 3,
    });
    assert.equal((await stockPage(1)).data[0]?.warehouseId, origin.id);
    assert.equal((await stockPage(1, true)).data[0]?.warehouseId, destination.id);
    await client.query("update stock set reserved_quantity=0 where id=$1", [source.id]);

    const itemCountBeforeShortage = (await client.query("select count(*)::int count from movement_items where company_id=$1", [company.id])).rows[0].count;
    const balancesBeforeShortage = (await client.query("select coalesce(sum(current_quantity),0)::int quantity from lots where company_id=$1 and warehouse_id=$2", [company.id, origin.id])).rows[0].quantity;
    await assert.rejects(exit(100), /Stock insuficiente en lotes vigentes/);
    assert.equal((await client.query("select count(*)::int count from movement_items where company_id=$1", [company.id])).rows[0].count, itemCountBeforeShortage);
    assert.equal((await client.query("select coalesce(sum(current_quantity),0)::int quantity from lots where company_id=$1 and warehouse_id=$2", [company.id, origin.id])).rows[0].quantity, balancesBeforeShortage);

    const [mixedVariant] = await db.insert(schema.productVariants).values({
      companyId: company.id,
      productId: product.id,
      name: `${marker}-mixed`,
      sku: `${marker}-mixed`,
    }).returning();
    assert.ok(mixedVariant);
    for (const type of [MovementType.EXIT, MovementType.TRANSFER] as const) {
      const preferred = await addLot(`${type}-first`, 2, expirationOnDayOffset(0), new Date(now), mixedVariant.id);
      const fallback = await addLot(`${type}-second`, 3, expirationOnDayOffset(1), new Date(now), mixedVariant.id);
      const automatic = { productId: product.id, variantId: mixedVariant.id, quantity: 3 };
      const explicit = { ...automatic, lotId: preferred.id.toUpperCase(), quantity: 2 };
      const moving = type === MovementType.TRANSFER;
      const mixed = await MovementsService.create({
        type,
        reason: moving ? MovementReason.MANUAL : MovementReason.SALE,
        warehouseOriginId: origin.id,
        warehouseDestinationId: moving ? destination.id : null,
        items: moving ? [explicit, automatic] : [automatic, explicit],
      }, company.id, user.id);
      const { rows } = await client.query("select lot_id, quantity from movement_items where movement_id=$1", [mixed.id]);
      assert.equal(rows.length, 2);
      assert.deepEqual(new Map(rows.map(({ lot_id, quantity }) => [lot_id, quantity])), new Map([
        [preferred.id, 2], [fallback.id, 3],
      ]));
      const sourceBalance = await StocksService.getBalance({ ...location, variantId: mixedVariant.id }, company.id);
      assert.equal(sourceBalance.quantity, 0);
    }

    const [concurrentProduct] = await db.insert(schema.products).values({
      companyId: company.id,
      name: `${marker}-concurrent`,
      sku: `${marker}-concurrent`,
      hasLots: true,
    }).returning();
    assert.ok(concurrentProduct);
    const [concurrentVariant] = await db.insert(schema.productVariants).values({
      companyId: company.id,
      productId: concurrentProduct.id,
      name: marker,
      sku: `${marker}-concurrent-variant`,
      costPriceCents: 100,
    }).returning();
    assert.ok(concurrentVariant);
    const [concurrentLot] = await db.insert(schema.lots).values({
      companyId: company.id,
      productId: concurrentProduct.id,
      variantId: concurrentVariant.id,
      warehouseId: origin.id,
      lotNumber: `${marker}-concurrent-lot`,
      initialQuantity: 0,
      currentQuantity: 0,
      expirationDate: null,
    }).returning();
    assert.ok(concurrentLot);
    await MovementsService.create({
      type: MovementType.ENTRY,
      reason: MovementReason.PURCHASE,
      warehouseDestinationId: origin.id,
      items: [{ productId: concurrentProduct.id, variantId: concurrentVariant.id, lotId: concurrentLot.id, quantity: 5, unitCostCents: 1 }],
    }, company.id, user.id);
    const concurrentExit = (quantity = 4) => MovementsService.create({
      type: MovementType.EXIT,
      reason: MovementReason.SALE,
      warehouseOriginId: origin.id,
      items: [{ productId: concurrentProduct.id, variantId: concurrentVariant.id, lotId: null, quantity, unitCostCents: 0 }],
    }, company.id, user.id);
    const concurrentResults = await Promise.allSettled([concurrentExit(), concurrentExit()]);
    assert.equal(concurrentResults.filter((result) => result.status === "fulfilled").length, 1);
    assert.equal(concurrentResults.filter((result) => result.status === "rejected").length, 1);
    const concurrentBalance = await client.query(
      "select s.quantity stock_quantity,l.current_quantity lot_quantity from stock s join lots l on l.company_id=s.company_id and l.product_id=s.product_id and l.variant_id=s.variant_id and l.warehouse_id=s.warehouse_id where s.company_id=$1 and s.product_id=$2",
      [company.id, concurrentProduct.id]
    );
    assert.deepEqual(concurrentBalance.rows[0], { stock_quantity: 1, lot_quantity: 1 });

    const disableTracking = () => ProductsService.update(concurrentProduct.id, {
      ...concurrentProduct, hasLots: false,
    }, company.id, user.id);
    const trackedEntry = () => MovementsService.create({
      type: MovementType.ENTRY,
      reason: MovementReason.PURCHASE,
      warehouseDestinationId: origin.id,
      items: [{ productId: concurrentProduct.id, variantId: concurrentVariant.id, lotId: concurrentLot.id, quantity: 1, unitCostCents: 1 }],
    }, company.id, user.id);
    const configurationFootprint = async () => (await client.query(`
      select has_lots,
        (select quantity from stock where company_id = $1 and variant_id = $3 and warehouse_id = $4) as stock,
        (select current_quantity from lots where company_id = $1 and id = $5) as lot,
        (select count(*)::int from kardex where company_id = $1 and lot_id = $5) as history
      from products where company_id = $1 and id = $2
    `, [company.id, concurrentProduct.id, concurrentVariant.id, origin.id, concurrentLot.id])).rows[0];

    const beforeDisable = await configurationFootprint();
    await assert.rejects(disableTracking(), (error) => error instanceof ConflictError && /lotes.*saldo/.test(error.message));
    assert.deepEqual(await configurationFootprint(), beforeDisable);
    await concurrentExit(1);

    const [disable, staleEntry] = await Promise.allSettled([disableTracking(), trackedEntry()]);
    assert.notEqual(disable.status, staleEntry.status);
    if (staleEntry.status === "fulfilled") {
      await concurrentExit(1);
      await disableTracking();
    }
    const disabledFootprint = await configurationFootprint();
    assert.equal(disabledFootprint.has_lots, false);
    assert.equal(disabledFootprint.stock, 0);
    assert.equal(disabledFootprint.lot, 0);
    assert.ok(disabledFootprint.history > beforeDisable.history);
    await assert.rejects(trackedEntry(), /ya no se gestiona por lotes/);
    assert.deepEqual(await configurationFootprint(), disabledFootprint);

    const raceLot = await addLot("entry-or-delete", 0, null, new Date());
    const spareLot = await addLot("second-delete-candidate", 0, null, new Date());
    const beforeRace = await StocksService.getBalance(location, company.id);
    const [deletion, entry] = await Promise.allSettled([
      LotsService.deleteMany([raceLot.id, spareLot.id], company.id),
      MovementsService.create({
        type: MovementType.ENTRY,
        reason: MovementReason.PURCHASE,
        warehouseDestinationId: origin.id,
        items: [{ productId: product.id, variantId: variant.id, lotId: raceLot.id, quantity: 2, unitCostCents: 1 }],
      }, company.id, user.id),
    ]);
    assert.notEqual(deletion.status, entry.status);
    const afterRace = await StocksService.getBalance(location, company.id);
    const raceLots = await client.query("select id, current_quantity from lots where id = any($1::uuid[])", [[raceLot.id, spareLot.id]]);
    const raceHistory = await client.query("select count(*)::int as count from kardex where lot_id = $1", [raceLot.id]);
    if (entry.status === "fulfilled") {
      assert.equal(raceLots.rowCount, 2);
      assert.equal(raceLots.rows.find(({ id }) => id === raceLot.id)?.current_quantity, 2);
      assert.equal(afterRace.quantity, beforeRace.quantity + 2);
      assert.equal(raceHistory.rows[0].count, 1);
    } else {
      assert.equal(raceLots.rowCount, 0);
      assert.equal(afterRace.quantity, beforeRace.quantity);
      assert.equal(raceHistory.rows[0].count, 0);
    }

    const referenceLot = await addLot("reference-conflict", 0, null, new Date());
    const beforeReference = await StocksService.getBalance(location, company.id);
    const register = (referenceNumber: string) => MovementsService.create({
      type: MovementType.ENTRY,
      reason: MovementReason.PURCHASE,
      referenceNumber,
      warehouseDestinationId: origin.id,
      items: [{ productId: product.id, variantId: variant.id, lotId: referenceLot.id, quantity: 2, unitCostCents: 1 }],
    }, company.id, user.id);
    const reference = `${marker}-reference`;
    const attempts = await Promise.allSettled([register(reference), register(reference)]);
    assert.deepEqual(attempts.map(({ status }) => status).sort(), ["fulfilled", "rejected"]);
    const rejected = attempts.find((result) => result.status === "rejected");
    assert.ok(rejected?.reason instanceof ConflictError);
    assert.match(rejected.reason.message, /número de referencia/);
    const referenceFootprint = await client.query(
      `select l.current_quantity, (select count(*)::int from kardex k where k.lot_id = l.id) as entries
       from lots l where l.id = $1`,
      [referenceLot.id]
    );
    assert.deepEqual(referenceFootprint.rows, [{ current_quantity: 2, entries: 1 }]);
    const afterReference = await StocksService.getBalance(location, company.id);
    assert.equal(afterReference.quantity, beforeReference.quantity + 2);
    const corrected = await register(`${reference}-corrected`);
    assert.equal(corrected.referenceNumber, `${reference}-corrected`);
    assert.equal((await StocksService.getBalance(location, company.id)).quantity, beforeReference.quantity + 4);

    const [roundedProduct] = await db.insert(schema.products).values({
      companyId: company.id, name: "Rounded transfer", sku: `${marker}-rounded`,
    }).returning();
    assert.ok(roundedProduct);
    const [roundedVariant] = await db.insert(schema.productVariants).values({
      companyId: company.id, productId: roundedProduct.id, name: "Rounded transfer", sku: `${marker}-rounded-variant`,
    }).returning();
    assert.ok(roundedVariant);
    const roundedPosition = { productId: roundedProduct.id, variantId: roundedVariant.id };
    const addValue = (warehouseId: string, quantity: number, unitCostCents?: number) => MovementsService.create({
      type: MovementType.ENTRY, reason: MovementReason.PURCHASE,
      warehouseDestinationId: warehouseId, items: [{ ...roundedPosition, quantity, unitCostCents }],
    }, company.id, user.id);
    await addValue(origin.id, 1, 0.01);
    await addValue(origin.id, 3);
    await addValue(destination.id, 1);
    const valuedTransfer = () => StocksService.transfer({
      ...roundedPosition, fromWarehouseId: origin.id, toWarehouseId: destination.id, quantity: 4,
    }, company.id, user.id);
    const transferFootprint = async (variantId = roundedVariant.id) => (await client.query(`
      select warehouse_id, quantity, kardex_sequence,
        (select count(*) from kardex k where k.company_id=s.company_id and k.variant_id=s.variant_id and k.warehouse_id=s.warehouse_id) as events
      from stock s where company_id=$1 and variant_id=$2 order by warehouse_id
    `, [company.id, variantId])).rows;
    const beforeRoundedTransfer = await transferFootprint();
    await assert.rejects(valuedTransfer(), /destino.*sin valoración/);
    assert.deepEqual(await transferFootprint(), beforeRoundedTransfer);

    await MovementsService.create({
      type: MovementType.EXIT, reason: MovementReason.SALE,
      warehouseOriginId: destination.id, items: [{ ...roundedPosition, quantity: 1 }],
    }, company.id, user.id);
    const acceptedTransfer = await valuedTransfer();
    const tinyAmounts = await client.query(
      "select unit_cost_cents, total_cost_cents from kardex where movement_id=$1",
      [acceptedTransfer.id]
    );
    assert.deepEqual(tinyAmounts.rows, [
      { unit_cost_cents: 0, total_cost_cents: "1" },
      { unit_cost_cents: 0, total_cost_cents: "1" },
    ]);

    await context.test("transferring into a homonymous lot requires matching calendar dates", async () => {
      const [datedVariant] = await db.insert(schema.productVariants).values({
        companyId: company.id, productId: product.id, name: "Dated transfer", sku: `${marker}-dated`,
      }).returning();
      assert.ok(datedVariant);
      const position = { productId: product.id, variantId: datedVariant.id };
      const manufactureDate = expirationOnDayOffset(-5);
      const expirationDate = expirationOnDayOffset(5);
      const lotFields = { ...position, companyId: company.id, lotNumber: "shared-dates", initialQuantity: 0, currentQuantity: 0 };
      const [sourceLot, targetLot] = await db.insert(schema.lots).values([
        { ...lotFields, warehouseId: origin.id, manufactureDate, expirationDate },
        { ...lotFields, warehouseId: destination.id, expirationDate: expirationOnDayOffset(20) },
      ]).returning();
      assert.ok(sourceLot && targetLot);
      for (const lot of [sourceLot, targetLot]) {
        await MovementsService.create({
          type: MovementType.ENTRY, reason: MovementReason.PURCHASE,
          warehouseDestinationId: lot.warehouseId,
          items: [{ ...position, lotId: lot.id, quantity: 2, unitCostCents: 1 }],
        }, company.id, user.id);
      }
      const explicitTransfer = () => MovementsService.create({
        type: MovementType.TRANSFER, reason: MovementReason.MANUAL,
        warehouseOriginId: origin.id, warehouseDestinationId: destination.id,
        items: [{ ...position, lotId: sourceLot.id, quantity: 1 }],
      }, company.id, user.id);
      const footprint = async () => ({
        history: await snapshot(),
        stock: await transferFootprint(datedVariant.id),
        lots: (await client.query(`select id, manufacture_date, expiration_date, initial_quantity, current_quantity
          from lots where id = any($1::uuid[]) order by id`, [[sourceLot.id, targetLot.id]])).rows,
      });
      const dateConflict = (error: unknown) => error instanceof ConflictError && /shared-dates.*fechas distintas/.test(error.message);
      const beforeRejection = await footprint();
      await assert.rejects(explicitTransfer(), dateConflict);
      await assert.rejects(StocksService.transfer({
        ...position, fromWarehouseId: origin.id, toWarehouseId: destination.id, quantity: 1,
      }, company.id, user.id), dateConflict);
      assert.deepEqual(await footprint(), beforeRejection);

      await LotsService.update(targetLot.id, {
        lotNumber: targetLot.lotNumber, manufactureDate: null, expirationDate,
      }, company.id);
      await assert.rejects(explicitTransfer(), dateConflict);

      const targetManufacture = new Date(manufactureDate.getTime() + 3_600_000);
      const targetExpiration = new Date(expirationDate.getTime() + 3_600_000);
      await LotsService.update(targetLot.id, {
        lotNumber: targetLot.lotNumber, manufactureDate: targetManufacture, expirationDate: targetExpiration,
      }, company.id);
      const accepted = await explicitTransfer();
      const [updatedSource, updatedTarget] = await Promise.all([
        LotsService.getById(sourceLot.id, company.id), LotsService.getById(targetLot.id, company.id),
      ]);
      assert.deepEqual([updatedSource.currentQuantity, updatedTarget.currentQuantity], [1, 3]);
      assert.deepEqual([updatedTarget.manufactureDate, updatedTarget.expirationDate], [targetManufacture, targetExpiration]);
      const history = await client.query("select lot_id from kardex where movement_id=$1 order by lot_id", [accepted.id]);
      assert.deepEqual(history.rows.map(({ lot_id }) => lot_id), [sourceLot.id, targetLot.id].sort());
    });

    await context.test("a manual lot creation and a transfer serialize without deadlock", async () => {
      const lot = await addLot("racing-destination", 1, expirationOnDayOffset(6), new Date(now));
      const position = { productId: product.id, variantId: variant.id };
      let creation: Promise<unknown> | undefined;
      const movement = await db.transaction(async (tx) => {
        const { rows: [backend] } = await tx.execute<{ pid: number }>(sql`select pg_backend_pid() as pid`);
        assert.ok(backend);
        await tx.select({ id: schema.products.id }).from(schema.products)
          .where(eq(schema.products.id, product.id)).for("update");
        creation = LotsService.create({
          ...position, warehouseId: destination.id, lotNumber: lot.lotNumber,
          manufactureDate: null, expirationDate: expirationOnDayOffset(20),
        }, company.id).then(() => null, (error: unknown) => error);
        const deadline = Date.now() + 5_000;
        for (;;) {
          const { rows: [waiting] } = await client.query<{ blocked: boolean }>(`
            select exists (select 1 from pg_stat_activity
              where datname = current_database() and $1::integer = any(pg_blocking_pids(pid))) as blocked
          `, [backend.pid]);
          if (waiting?.blocked) break;
          assert.ok(Date.now() < deadline, "expected lot creation to wait for the locked product");
          await wait(20);
        }
        return MovementsService.createInTransaction(tx, {
          type: MovementType.TRANSFER, reason: MovementReason.MANUAL,
          warehouseOriginId: origin.id, warehouseDestinationId: destination.id,
          items: [{ ...position, lotId: lot.id, quantity: 1 }],
        }, company.id, user.id);
      });
      assert.ok(creation);
      const failure = await creation;
      assert.ok(failure instanceof ConflictError, String(failure instanceof Error ? failure.cause ?? failure.message : failure));
      const { rows } = await client.query(`select l.current_quantity, l.expiration_date from lots l
        join kardex k on k.lot_id = l.id where k.movement_id=$1 and k.warehouse_id=$2`,
        [movement.id, destination.id]);
      assert.deepEqual(rows, [{ current_quantity: 1, expiration_date: lot.expirationDate }]);
    });

    await context.test("inactive destinations and items reject new entries while allowing stock removal", async () => {
      const [closing] = await db.insert(schema.warehouses).values({
        companyId: company.id, name: `${marker}-closing`,
      }).returning();
      const [plainProduct] = await db.insert(schema.products).values({
        companyId: company.id, name: "Non-tracked closure fixture", sku: `${marker}-closure`,
      }).returning();
      assert.ok(closing && plainProduct);
      const [plainVariant] = await db.insert(schema.productVariants).values({
        companyId: company.id, productId: plainProduct.id, name: "Standard", sku: `${marker}-closure`,
      }).returning();
      assert.ok(plainVariant);
      const position = { productId: plainProduct.id, variantId: plainVariant.id };
      const entry = (warehouseDestinationId: string) => MovementsService.create({
        type: MovementType.ENTRY, reason: MovementReason.PURCHASE, warehouseDestinationId,
        items: [{ ...position, quantity: 4, unitCostCents: 1.25 }],
      }, company.id, user.id);
      await entry(origin.id);
      await entry(closing.id);

      const inactive = (error: unknown) => error instanceof ConflictError && /destino.*inactivo/.test(error.message);
      let competingEntry: Promise<unknown> | undefined;
      await db.transaction(async (tx) => {
        const { rows: [backend] } = await tx.execute<{ pid: number }>(sql`select pg_backend_pid() as pid`);
        assert.ok(backend);
        await tx.update(schema.warehouses).set({ isActive: false }).where(eq(schema.warehouses.id, closing.id));
        competingEntry = entry(closing.id).then(() => null, (error: unknown) => error);
        const deadline = Date.now() + 5_000;
        for (;;) {
          const { rows: [waiting] } = await client.query<{ blocked: boolean }>(
            "select exists (select 1 from pg_stat_activity where datname = current_database() and $1::integer = any(pg_blocking_pids(pid))) as blocked",
            [backend.pid]
          );
          if (waiting?.blocked) break;
          assert.ok(Date.now() < deadline, "expected entry to wait for the warehouse deactivation");
          await wait(20);
        }
      });
      assert.ok(competingEntry && inactive(await competingEntry));
      await assert.rejects(entry(closing.id), inactive);
      await assert.rejects(entry(closing.id.toUpperCase()), inactive);
      await assert.rejects(StocksService.transfer({
        ...position, fromWarehouseId: origin.id, toWarehouseId: origin.id.toUpperCase(), quantity: 1,
      }, company.id, user.id), /distinto del origen/);
      await assert.rejects(StocksService.transfer({
        ...position, fromWarehouseId: origin.id, toWarehouseId: closing.id, quantity: 1,
      }, company.id, user.id), inactive);
      await db.update(schema.productVariants).set({ isActive: false }).where(eq(schema.productVariants.id, plainVariant.id));
      await assert.rejects(entry(origin.id), {
        code: "INACTIVE_MOVEMENT_CATALOG",
        selection: { code: "INACTIVE_MOVEMENT_CATALOG", field: "variantId", productId: plainProduct.id, variantId: plainVariant.id },
      });
      await db.update(schema.productVariants).set({ isActive: true }).where(eq(schema.productVariants.id, plainVariant.id));
      await db.update(schema.products).set({ isActive: false }).where(eq(schema.products.id, plainProduct.id));
      await assert.rejects(entry(origin.id), {
        code: "INACTIVE_MOVEMENT_CATALOG",
        selection: { code: "INACTIVE_MOVEMENT_CATALOG", field: "productId", productId: plainProduct.id },
      });
      await db.update(schema.productVariants).set({ isActive: false }).where(eq(schema.productVariants.id, plainVariant.id));
      const unchanged = await client.query("select quantity from stock where product_id=$1 order by quantity", [position.productId]);
      assert.deepEqual(unchanged.rows, [{ quantity: 4 }, { quantity: 4 }]);
      const beforeHistory = await client.query("select id from kardex where product_id=$1", [position.productId]);
      assert.equal(beforeHistory.rowCount, 2);

      await MovementsService.create({
        type: MovementType.EXIT, reason: MovementReason.SALE, warehouseOriginId: closing.id,
        items: [{ ...position, quantity: 1 }],
      }, company.id, user.id);
      await StocksService.transfer({
        ...position, fromWarehouseId: closing.id, toWarehouseId: origin.id, quantity: 1,
      }, company.id, user.id);
      const adjusted = await StocksService.adjust({
        ...position, warehouseId: closing.id, quantity: 3, reservedQuantity: 0,
      }, company.id, user.id);
      assert.equal(adjusted.quantity, 3);
    });

    await context.test("a variant removed during an entry preserves its other items and lot balances", async () => {
      const [removed] = await db.insert(schema.productVariants).values({
        companyId: company.id, productId: product.id, name: "Variante temporal", sku: `${marker}-temporary`,
      }).returning();
      assert.ok(removed);
      const before = await snapshot();
      let entry: Promise<unknown> | undefined;
      await db.transaction(async (tx) => {
        const { rows: [backend] } = await tx.execute<{ pid: number }>(sql`select pg_backend_pid() as pid`);
        assert.ok(backend);
        await tx.delete(schema.productVariants).where(eq(schema.productVariants.id, removed.id));
        entry = MovementsService.create({
          type: MovementType.ENTRY, reason: MovementReason.PURCHASE, warehouseDestinationId: origin.id,
          items: [
            { productId: product.id, variantId: variant.id, lotId: expired.id, quantity: 1, unitCostCents: 1 },
            { productId: product.id, variantId: removed.id, quantity: 2, unitCostCents: 1 },
          ],
          idempotencyKey: randomUUID(),
        }, company.id, user.id).then(() => null, (error: unknown) => error);
        const deadline = Date.now() + 5_000;
        for (;;) {
          const { rows: [waiting] } = await client.query<{ blocked: boolean }>(
            "select exists (select 1 from pg_stat_activity where datname = current_database() and $1::integer = any(pg_blocking_pids(pid))) as blocked",
            [backend.pid]
          );
          if (waiting?.blocked) break;
          assert.ok(Date.now() < deadline, "expected entry to wait for the variant deletion");
          await wait(20);
        }
      });
      const rejection = await entry;
      assert.ok(rejection instanceof MovementCatalogConflictError);
      assert.deepEqual(rejection.selection, {
        code: "UNAVAILABLE_MOVEMENT_CATALOG", field: "variantId", productId: product.id, variantId: removed.id,
      });
      assert.deepEqual(await snapshot(), before);
    });

    await context.test("unavailable origin or destination leaves stock, lots and movement history intact", async () => {
      const [tracked] = await db.insert(schema.products).values({
        companyId: company.id, name: "Almacén retirado", sku: `${marker}-retired-warehouse`, hasLots: true,
      }).returning();
      assert.ok(tracked);
      const [trackedVariant] = await db.insert(schema.productVariants).values({
        companyId: company.id, productId: tracked.id, name: "Estándar", sku: `${marker}-retired-warehouse`,
      }).returning();
      const [retired] = await db.insert(schema.warehouses).values({
        companyId: company.id, name: `${marker}-retired`,
      }).returning();
      assert.ok(trackedVariant && retired);
      const position = { productId: tracked.id, variantId: trackedVariant.id };
      const lot = await LotsService.create({
        ...position, warehouseId: origin.id, lotNumber: "ALMACÉN-RETIRADO", manufactureDate: null, expirationDate: null,
      }, company.id);
      await MovementsService.create({
        type: MovementType.ENTRY, reason: MovementReason.PURCHASE, warehouseDestinationId: origin.id,
        items: [{ ...position, lotId: lot.id, quantity: 3, unitCostCents: 125 }],
      }, company.id, user.id);
      const reserved = await client.query(
        "update stock set reserved_quantity=1 where company_id=$1 and variant_id=$2 and warehouse_id=$3",
        [company.id, trackedVariant.id, origin.id]
      );
      assert.equal(reserved.rowCount, 1);
      await db.delete(schema.warehouses).where(eq(schema.warehouses.id, retired.id));

      const snapshot = () => Promise.all([
        db.select().from(schema.stock).where(eq(schema.stock.productId, tracked.id)).orderBy(schema.stock.id),
        db.select().from(schema.lots).where(eq(schema.lots.productId, tracked.id)).orderBy(schema.lots.id),
        db.select().from(schema.movements).where(eq(schema.movements.companyId, company.id)).orderBy(schema.movements.id),
        db.select().from(schema.movementRequests).where(eq(schema.movementRequests.companyId, company.id)).orderBy(schema.movementRequests.idempotencyKey),
        db.select().from(schema.kardex).where(eq(schema.kardex.productId, tracked.id)).orderBy(schema.kardex.id),
      ]);
      const before = await snapshot();
      await assert.rejects(MovementsService.create({
        type: MovementType.EXIT, reason: MovementReason.SALE, warehouseOriginId: retired.id,
        items: [{ ...position, lotId: lot.id, quantity: 1 }], idempotencyKey: randomUUID(),
      }, company.id, user.id), { code: "MOVEMENT_WAREHOUSE_ORIGIN_UNAVAILABLE" });
      await assert.rejects(MovementsService.create({
        type: MovementType.ENTRY, reason: MovementReason.PURCHASE, warehouseDestinationId: retired.id,
        items: [{ ...position, lotId: lot.id, quantity: 1, unitCostCents: 125 }], idempotencyKey: randomUUID(),
      }, company.id, user.id), { code: "MOVEMENT_WAREHOUSE_DESTINATION_UNAVAILABLE" });
      await assert.rejects(StocksService.transfer({
        ...position, fromWarehouseId: origin.id, toWarehouseId: retired.id, quantity: 1, idempotencyKey: randomUUID(),
      }, company.id, user.id), { code: "MOVEMENT_WAREHOUSE_DESTINATION_UNAVAILABLE" });
      assert.deepEqual(await snapshot(), before);
    });

    await context.test("inbound capacity is checked across lines and rolls back transfers and lot changes", async () => {
      const maximum = 2_147_483_647;
      const [capacityVariant] = await db.insert(schema.productVariants).values({
        companyId: company.id, productId: product.id, name: "Capacidad", sku: `${marker}-capacity`,
      }).returning();
      assert.ok(capacityVariant);
      const position = { productId: product.id, variantId: capacityVariant.id };
      const sourceLot = await addLot("CAPACIDAD", 2, null, new Date(now), position.variantId);
      const destinationLot = await LotsService.create({
        ...position, warehouseId: destination.id, lotNumber: sourceLot.lotNumber,
        manufactureDate: null, expirationDate: null,
      }, company.id);
      const entry = (quantities: number[], warehouseId = destination.id, lotId = destinationLot.id) => MovementsService.create({
        type: MovementType.ENTRY, reason: MovementReason.PURCHASE, warehouseDestinationId: warehouseId,
        items: quantities.map((quantity, index) => ({
          productId: index === 0 ? position.productId : position.productId.toUpperCase(),
          variantId: index === 0 ? position.variantId : position.variantId.toUpperCase(),
          lotId, quantity, unitCostCents: 1,
        })),
      }, company.id, user.id);
      await entry([maximum - 1]);
      const balances = async () => (await client.query(`select
        (select array_agg(quantity order by warehouse_id) from stock where variant_id=$1) stock,
        (select array_agg(current_quantity order by id) from lots where variant_id=$1) lots,
        (select count(*) from movement_items where variant_id=$1) movement_items,
        (select count(*) from movements where company_id=$2) movements,
        (select count(*) from kardex where variant_id=$1) kardex
      `, [position.variantId, company.id])).rows[0];
      const before = await balances();
      const assertCapacityConflict = (error: unknown) => error instanceof ConflictError &&
        error.message.includes(destination.name) && error.message.includes(capacityVariant.name) &&
        /1 unidad adicional/.test(error.message);
      await assert.rejects(entry([1, 1]), assertCapacityConflict);
      const transfer = (quantity: number) => StocksService.transfer({
        ...position, fromWarehouseId: origin.id, toWarehouseId: destination.id, quantity,
      }, company.id, user.id);
      await assert.rejects(transfer(2), assertCapacityConflict);
      assert.deepEqual(await balances(), before);
      const competingTransfers = await Promise.allSettled([transfer(1), transfer(1)]);
      assert.equal(competingTransfers.filter(({ status }) => status === "fulfilled").length, 1);
      const blocked = competingTransfers.find(result => result.status === "rejected");
      assert.ok(blocked?.reason instanceof ConflictError);
      assert.match(blocked.reason.message, /0 unidades adicionales/);
      assert.equal((await StocksService.getBalance({ ...position, warehouseId: destination.id }, company.id)).quantity, maximum);
      assert.equal((await LotsService.getById(destinationLot.id, company.id)).currentQuantity, maximum);

      const historical = await addLot("CAPACIDAD-HISTORICA", 0, null, new Date(now), position.variantId);
      await db.update(schema.lots).set({ currentQuantity: maximum, initialQuantity: maximum })
        .where(eq(schema.lots.id, historical.id));
      const beforeHistorical = await balances();
      await assert.rejects(entry([1], origin.id, historical.id), (error: unknown) =>
        error instanceof ConflictError && error.message.includes(historical.lotNumber));
      assert.deepEqual(await balances(), beforeHistorical);
    });

    await context.test("lot creation reads current tracking and preserves existing metadata", async () => {
      const [trackingProduct] = await db.insert(schema.products).values({
        companyId: company.id, name: "Tracking revision", sku: `${marker}-tracking-revision`, hasLots: true,
      }).returning();
      assert.ok(trackingProduct);
      const [trackingVariant] = await db.insert(schema.productVariants).values({
        companyId: company.id, productId: trackingProduct.id, name: "Tracking variant", sku: `${marker}-tracking-variant`,
      }).returning();
      assert.ok(trackingVariant);
      const draft = {
        productId: trackingProduct.id, variantId: trackingVariant.id, warehouseId: origin.id,
        lotNumber: "tracking-existing", manufactureDate: null, expirationDate: null,
      };
      const existing = await LotsService.create(draft, company.id);
      await ProductsService.update(trackingProduct.id, {
        ...trackingProduct, hasLots: false, tagIds: [],
      }, company.id, user.id);
      const before = await snapshot();
      await assert.rejects(
        LotsService.create({ ...draft, lotNumber: "tracking-rejected" }, company.id),
        (error: unknown) => error instanceof ConflictError && /no tiene seguimiento por lotes/.test(error.message)
      );
      const lotRows = await db.select().from(schema.lots).where(eq(schema.lots.productId, trackingProduct.id));
      assert.deepEqual(lotRows, [existing]);
      assert.equal((await db.select().from(schema.stock).where(eq(schema.stock.productId, trackingProduct.id))).length, 0);
      assert.deepEqual(await snapshot(), before);
    });

    await context.test("lot writes accept the same calendar day and reject earlier dates", async () => {
      const dates = {
        lotNumber: "same-day",
        manufactureDate: new Date("2026-12-04T18:00:00Z"),
        expirationDate: new Date("2026-12-04T00:00:00Z"),
      };
      const lot = await LotsService.create({ ...location, ...dates }, company.id);
      assert.deepEqual(lot.manufactureDate, dates.manufactureDate);
      assert.deepEqual(lot.expirationDate, dates.expirationDate);
      const invalid = { ...dates, lotNumber: "earlier-day", expirationDate: new Date("2026-12-03T23:59:59Z") };
      const error = /mismo día de fabricación/;
      await assert.rejects(LotsService.create({ ...location, ...invalid }, company.id), error);
      await assert.rejects(LotsService.update(lot.id, invalid, company.id), error);
      assert.deepEqual((await db.select().from(schema.lots).where(eq(schema.lots.id, lot.id)))[0], lot);
      const updated = await LotsService.update(lot.id, { ...dates, expirationDate: null }, company.id);
      assert.equal(updated.expirationDate, null);
    });

    await context.test("partial lot edits preserve omitted dates and serialize conflicting changes", async () => {
      const lot = await LotsService.create({
        ...location,
        lotNumber: "partial-lot-dates",
        manufactureDate: new Date("2030-01-01T00:00:00Z"),
        expirationDate: new Date("2030-01-31T00:00:00Z"),
      }, company.id);
      const attempts = await Promise.allSettled([
        LotsService.update(lot.id, { manufactureDate: new Date("2030-01-20T00:00:00Z") }, company.id),
        LotsService.update(lot.id, { expirationDate: new Date("2030-01-10T00:00:00Z") }, company.id),
      ]);
      const saved = attempts.find((result) => result.status === "fulfilled");
      const rejected = attempts.find((result) => result.status === "rejected");
      assert.ok(saved && rejected);
      assert.match(rejected.reason.message, /mismo día de fabricación/);
      assert.match(rejected.reason.message, /fabricación registrada|vencimiento registrado/);
      assert.deepEqual((await db.select().from(schema.lots).where(eq(schema.lots.id, lot.id)))[0], saved.value);

      const renamed = await LotsService.update(lot.id, { lotNumber: "partial-lot-renamed" }, company.id);
      assert.equal(renamed.lotNumber, "partial-lot-renamed");
      assert.deepEqual(renamed.manufactureDate, saved.value.manufactureDate);
      assert.deepEqual(renamed.expirationDate, saved.value.expirationDate);
      const cleared = await LotsService.update(lot.id, { expirationDate: null }, company.id);
      assert.equal(cleared.expirationDate, null);
      assert.deepEqual(cleared.manufactureDate, renamed.manufactureDate);
      assert.equal(cleared.initialQuantity, lot.initialQuantity);
      assert.equal(cleared.currentQuantity, lot.currentQuantity);
    });

    await context.test("diagnoses large lot totals and positions missing stock without writing", async () => {
      const { KardexService } = await import("../src/models/kardex/mvc/service");
      const [overflow, missing] = await db.insert(schema.warehouses).values([
        { companyId: company.id, name: `${marker}-overflow-diagnostic` },
        { companyId: company.id, name: `${marker}-missing-diagnostic` },
      ]).returning();
      assert.ok(overflow && missing);
      const position = { companyId: company.id, productId: product.id, variantId: variant.id };
      const [recorded] = await db.insert(schema.stock).values({
        ...position, warehouseId: overflow.id, quantity: 2_147_483_647,
      }).returning();
      assert.ok(recorded);
      await db.insert(schema.lots).values([
        { ...position, warehouseId: overflow.id, lotNumber: "LARGO-1", initialQuantity: 2_147_483_647, currentQuantity: 2_147_483_647 },
        { ...position, warehouseId: overflow.id, lotNumber: "LARGO-2", initialQuantity: 9, currentQuantity: 9 },
        { ...position, warehouseId: missing.id, lotNumber: "SIN-STOCK", initialQuantity: 7, currentQuantity: 7 },
      ]);
      const [movement] = await db.insert(schema.movements).values({
        companyId: company.id, warehouseDestinationId: missing.id, responsibleUserId: user.id,
        type: MovementType.ENTRY, reason: MovementReason.PURCHASE,
      }).returning();
      assert.ok(movement);
      const [movementItem] = await db.insert(schema.movementItems).values({
        ...position, movementId: movement.id, quantity: 6,
      }).returning();
      assert.ok(movementItem);
      await db.insert(schema.kardex).values({
        ...position, warehouseId: missing.id, movementId: movement.id, movementItemId: movementItem.id,
        type: MovementType.ENTRY, reason: MovementReason.PURCHASE, sequence: 1, entryQuantity: 6, balanceQuantity: 6,
      });

      const { data } = await KardexService.getDiagnostics(company.id, { page: 1, perPage: 100 });
      const wide = data.find(({ warehouse_id }) => warehouse_id === overflow.id);
      assert.equal(wide?.code, "stock_lots_quantity");
      assert.equal(wide?.lot_quantity, 2_147_483_656);
      assert.equal(wide?.stock_quantity, 2_147_483_647);
      assert.equal(wide?.stock_id, recorded.id);
      assert.equal(wide?.warehouse_name, overflow.name);
      const orphan = data.filter(({ warehouse_id }) => warehouse_id === missing.id);
      assert.deepEqual(orphan.map(({ code, stock_quantity, kardex_quantity, lot_quantity }) =>
        [code, stock_quantity, kardex_quantity, lot_quantity]), [
        ["stock_kardex_quantity", null, 6, null],
        ["stock_lots_quantity", null, null, 7],
      ]);
      assert.deepEqual((await KardexService.getDiagnostics(otherCompany.id, { page: 1, perPage: 100 })).data, []);
      const storedStock = await db.select().from(schema.stock).where(eq(schema.stock.warehouseId, missing.id));
      assert.deepEqual(storedStock, []);
    });

    await context.test("a counted lot of a retired variant can be corrected", async () => {
      const counted = await addLot("retired-count", 0, expirationOnDayOffset(10), new Date(now));
      await db.update(schema.products).set({ isActive: false }).where(eq(schema.products.id, product.id));
      await db.update(schema.productVariants).set({ isActive: false }).where(eq(schema.productVariants.id, variant.id));
      await MovementsService.create({
        type: MovementType.ENTRY, reason: MovementReason.ADJUSTMENT, warehouseDestinationId: origin.id,
        items: [{ productId: product.id, variantId: variant.id, lotId: counted.id, quantity: 1 }],
      }, company.id, user.id);
      assert.equal((await LotsService.getById(counted.id, company.id)).currentQuantity, 1);
    });
  } finally {
    if (appDb) {
      await client.query("delete from audit_events where company_id in (select id from companies where name=$1)", [marker]);
      await client.query("delete from companies where name like $1", [`${marker}%`]);
      await client.query("delete from users where email=$1", [`${marker}@test.invalid`]);
      await appDb.$client.end();
    }
    await client.end();
  }
});
