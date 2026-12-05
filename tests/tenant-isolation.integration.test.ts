import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";

import { ConflictError } from "../src/core/errors";
import type { GetLotsSchema } from "../src/models/lots/schemas";
import { getUniqueViolationConstraint } from "../src/server/db/utils";
import { prepareTestSchema } from "./helpers/postgres-schema";

const databaseUrl = process.env.TEST_DATABASE_URL;

test(
  "tenant isolation rejects cross-company references and hides joined data",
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
      JWT_SECRET: "tenant-test-secret-never-use-in-production",
      COOKIE_SECURE: "false",
      NEXT_PUBLIC_API_URL: "http://localhost:3000",
    });

    const { Client } = await import("pg");
    const client = new Client({ connectionString: databaseUrl });
    await client.connect();
    let integrationDb: { $client: { end: () => Promise<void> } } | undefined;
    try {
      await prepareTestSchema(client, databaseUrl!, [
        "users", "companies", "memberships", "products", "stock", "kardex",
      ]);
      const sessionVersion = await client.query(
        "select 1 from information_schema.columns where table_schema = 'public' and table_name = 'users' and column_name = 'session_version'"
      );
      assert.equal(sessionVersion.rowCount, 1, "Application schema is missing session_version");

      const [
        { db },
        schema,
        { ProductsService },
        { CategoriesService },
        { ProductOptionsService },
        { ProductVariantsService },
        { LotsService },
        { WarehousesService },
        { SuppliersService },
        { TagsService },
        { UnitsOfMeasureService },
        { StocksService },
        { MovementsService },
        { MovementItemsService },
        { ProductSuppliersService },
        { KardexService },
        { createProductSchema, updateProductSchema },
        { productsSearchParamsCache },
        { createCategorySchema, categoriesSearchParamsCache },
        { createProductOptionSchema },
        { createProductVariantSchema, updateProductVariantSchema },
        { createLotSchema, updateLotSchema },
        { lotsSearchParamsCache },
        { adjustStockSchema, transferStockSchema },
        { stockSearchParamsCache },
        { createMovementSchema, movementsSearchParamsCache },
        { createProductSupplierSchema, updateProductSupplierSchema, productSuppliersQueryKeys, productSuppliersSearchParamsCache },
        { createWarehouseSchema, warehousesSearchParamsCache },
        { movementItemsSearchParamsCache },
        { MovementType, MovementReason, TagEntityType },
        { kardexSearchParamsCache },
      ] = await Promise.all([
        import("../src/server/db/index"),
        import("../src/server/db/schema"),
        import("../src/models/products/mvc/service"),
        import("../src/models/categories/mvc/service"),
        import("../src/models/product-options/mvc/service"),
        import("../src/models/product-variants/mvc/service"),
        import("../src/models/lots/mvc/service"),
        import("../src/models/warehouses/mvc/service"),
        import("../src/models/suppliers/mvc/service"),
        import("../src/models/tags/mvc/service"),
        import("../src/models/units-of-measure/mvc/service"),
        import("../src/models/stocks/mvc/service"),
        import("../src/models/movements/mvc/service"),
        import("../src/models/movement-items/mvc/service"),
        import("../src/models/product-suppliers/mvc/service"),
        import("../src/models/kardex/mvc/service"),
        import("../src/models/products/schemas"),
        import("../src/models/products/schemas"),
        import("../src/models/categories/schemas"),
        import("../src/models/product-options/schemas"),
        import("../src/models/product-variants/schemas"),
        import("../src/models/lots/schemas"),
        import("../src/models/lots/schemas"),
        import("../src/models/stocks/schemas"),
        import("../src/models/stocks/schemas"),
        import("../src/models/movements/schemas"),
        import("../src/models/product-suppliers/schemas"),
        import("../src/models/warehouses/schemas"),
        import("../src/models/movement-items/schemas"),
        import("../src/core/constants"),
        import("../src/models/kardex/schemas"),
      ]);
      integrationDb = db;

      const marker = randomUUID();
      const [companyA] = await db.insert(schema.companies).values({ name: `Tenant A ${marker}`, country: "PE" }).returning();
      const [companyB] = await db.insert(schema.companies).values({ name: `Tenant B ${marker}`, country: "PE" }).returning();
      assert.ok(companyA && companyB);
      const [userB] = await db.insert(schema.users).values({
        name: `User B ${marker}`, paternalLastName: "Tenant", maternalLastName: "B",
        email: `tenant-b-${marker}@example.test`, password: "unused-test-password",
      }).returning();
      const [userA] = await db.insert(schema.users).values({
        name: `User A ${marker}`, paternalLastName: "Tenant", maternalLastName: "A",
        email: `tenant-a-${marker}@example.test`, password: "unused-test-password",
      }).returning();
      assert.ok(userA && userB);
      await db.insert(schema.memberships).values({ userId: userA.id, companyId: companyA.id });
      await db.insert(schema.memberships).values({ userId: userB.id, companyId: companyB.id });

      const [categoryA] = await db.insert(schema.categories).values({ name: `Category A ${marker}`, companyId: companyA.id }).returning();
      const [categoryB] = await db.insert(schema.categories).values({ name: `Category B ${marker}`, companyId: companyB.id }).returning();
      const [unitA] = await db.insert(schema.unitsOfMeasure).values({ name: `Unit A ${marker}`, symbol: `ua${marker.slice(0, 4)}`, companyId: companyA.id }).returning();
      await db.insert(schema.unitsOfMeasure).values({ name: `Unit B ${marker}`, symbol: `ub${marker.slice(0, 4)}`, companyId: companyB.id });
      const [tagA] = await db.insert(schema.tags).values({ name: `Tag A ${marker}`, color: "#ffffff", companyId: companyA.id }).returning();
      const [tagB] = await db.insert(schema.tags).values({ name: `Tag B ${marker}`, color: "#000000", companyId: companyB.id }).returning();
      const [supplierA] = await db.insert(schema.suppliers).values({ name: `Supplier A ${marker}`, companyId: companyA.id }).returning();
      const [supplierB] = await db.insert(schema.suppliers).values({ name: `Supplier B ${marker}`, companyId: companyB.id }).returning();
      const [warehouseA] = await db.insert(schema.warehouses).values({ name: `Warehouse A ${marker}`, companyId: companyA.id }).returning();
      const [warehouseB] = await db.insert(schema.warehouses).values({ name: `Warehouse B ${marker}`, companyId: companyB.id }).returning();
      const [warehouseA2] = await db.insert(schema.warehouses).values({ name: `Warehouse A2 ${marker}`, companyId: companyA.id }).returning();
      await assert.rejects(WarehousesService.create(createWarehouseSchema.parse({
        name: `Cross warehouse ${marker}`, responsibleUserId: userB.id, isActive: true,
      }), companyA.id), /El responsable no está disponible/);
      const [productA] = await db.insert(schema.products).values({ name: `Product A ${marker}`, sku: `a-${marker}`, companyId: companyA.id }).returning();
      const [productB] = await db.insert(schema.products).values({ name: `Product B ${marker}`, sku: `b-${marker}`, companyId: companyB.id }).returning();
      assert.ok(categoryA && categoryB && unitA && tagA && tagB && supplierA && supplierB && warehouseA && warehouseA2 && warehouseB && productA && productB);
      {
        const { eq } = await import("drizzle-orm");
        const [responsible] = await db.insert(schema.users).values({
          name: `Responsable ${marker}`, paternalLastName: "Tenant", maternalLastName: "A",
          email: `tenant-responsible-${marker}@example.test`, password: "unused-test-password",
        }).returning({ id: schema.users.id });
        assert.ok(responsible);
        const [membership] = await db.insert(schema.memberships)
          .values({ userId: responsible.id, companyId: companyA.id })
          .returning({ id: schema.memberships.id });
        assert.ok(membership);
        const warehouse = { name: warehouseA2.name, isActive: true };
        await WarehousesService.update(
          warehouseA2.id,
          { ...warehouse, responsibleUserId: responsible.id },
          companyA.id
        );
        await db.update(schema.memberships).set({ isActive: false })
          .where(eq(schema.memberships.id, membership.id));

        const edited = await WarehousesService.update(
          warehouseA2.id,
          { ...warehouse, address: "Av. Lima 100", responsibleUserId: responsible.id.toUpperCase() },
          companyA.id
        );
        assert.equal(edited.responsibleUserId, responsible.id);
        assert.equal(edited.address, "Av. Lima 100");
        await assert.rejects(
          WarehousesService.create({ ...warehouse, responsibleUserId: responsible.id }, companyA.id),
          /El responsable no está disponible/
        );

        await db.update(schema.users).set({ isActive: false }).where(eq(schema.users.id, responsible.id));
        await db.update(schema.memberships).set({ isActive: true })
          .where(eq(schema.memberships.id, membership.id));
        await assert.rejects(
          WarehousesService.update(
            warehouseA.id,
            { name: warehouseA.name, isActive: true, responsibleUserId: responsible.id },
            companyA.id
          ),
          /El responsable no está disponible/
        );
        const listing = await WarehousesService.getAll(warehousesSearchParamsCache.parse({}), companyA.id);
        const assigned = listing.data.find((entry) => entry.id === warehouseA2.id);
        assert.equal(assigned?.responsibleUserId, responsible.id);
        assert.equal(assigned?.responsibleUserName, null);
        assert.equal(assigned?.responsibleUserEmail, null);
        const cleared = await WarehousesService.update(
          warehouseA2.id,
          { ...warehouse, responsibleUserId: null },
          companyA.id
        );
        assert.equal(cleared.responsibleUserId, null);
      }
      {
        const dateName = `Calendar ${marker}`;
        const seeded = await client.query(
          "insert into products (company_id, name, sku, created_at) select $1, $2, $3 || n::text, created_at::timestamptz from unnest($4::text[]) with ordinality as dates(created_at, n) returning id, sku",
          [companyA.id, dateName, `calendar-${marker}-`, [
            "2026-12-03T04:59:59.999999Z", "2026-12-03T05:00:00.000Z",
            "2026-12-04T04:59:59.999999Z", "2026-12-04T05:00:00.000Z",
          ]]
        );
        const day = String(Date.UTC(2026, 11, 3));
        const expected = seeded.rows.filter(({ sku }) => /-[23]$/.test(sku)).map(({ id }) => id).sort();
        const basic = productsSearchParamsCache.parse({ name: dateName, createdAt: `${day},${day}` });
        assert.deepEqual((await ProductsService.getAll(basic, companyA.id)).data.map(({ id }) => id).sort(), expected);
        for (const filterFlag of ["advancedFilters", "commandFilters"]) {
          const filters = [
            { id: "name", variant: "text", operator: "iLike", value: dateName, filterId: "date-name" },
            { id: "createdAt", variant: "dateRange", operator: "eq", value: day, filterId: "date-range" },
          ];
          const search = productsSearchParamsCache.parse({ filterFlag, filters: JSON.stringify(filters) });
          assert.deepEqual((await ProductsService.getAll(search, companyA.id)).data.map(({ id }) => id).sort(), expected);
          filters[1] = { ...filters[1]!, operator: "isEmpty", value: "" };
          const empty = productsSearchParamsCache.parse({ filterFlag, filters: JSON.stringify(filters) });
          assert.deepEqual((await ProductsService.getAll(empty, companyA.id)).data, []);
        }
        await client.query("delete from products where company_id=$1 and name=$2", [companyA.id, dateName]);
      }
      assert.ok((await SuppliersService.get(companyA.id)).every((supplier) => supplier.companyId === companyA.id));
      assert.ok((await TagsService.get(companyA.id)).every((tag) => tag.companyId === companyA.id));
      assert.ok((await UnitsOfMeasureService.get(companyA.id)).every((unit) => unit.companyId === companyA.id));
      const [variantA] = await db.insert(schema.productVariants).values({ name: `Variant A ${marker}`, sku: `va-${marker}`, costPriceCents: 1, salePriceCents: 1, companyId: companyA.id, productId: productA.id }).returning();
      const [variantB] = await db.insert(schema.productVariants).values({ name: `Variant B ${marker}`, sku: `vb-${marker}`, companyId: companyB.id, productId: productB.id }).returning();
      assert.ok(variantA && variantB);
      {
        const sku = `search_${marker}%`;
        const [inactive] = await db.insert(schema.products).values({
          name: "Inactive search product", sku: `excluded-${marker}`, companyId: companyA.id, isActive: false,
        }).returning();
        assert.ok(inactive);
        const [target] = await db.insert(schema.productVariants).values([
          { name: "Search target", sku, companyId: companyA.id, productId: productA.id },
          { name: "Foreign match", sku, companyId: companyB.id, productId: productB.id },
          { name: "Foreign link", sku: `foreign-${marker}`, companyId: companyB.id, productId: productA.id },
          { name: "Inactive match", sku: `inactive-${marker}`, companyId: companyA.id, productId: productA.id, isActive: false },
        ]).returning({ id: schema.productVariants.id });
        assert.ok(target);
        await db.insert(schema.products).values(Array.from({ length: 22 }, (_, index) => ({
          name: `First ${sku} ${index}`, sku: `partial-${marker}-${index}`, companyId: companyA.id,
        })));
        assert.equal((await ProductsService.getOptions(companyA.id, {})).length, 20);
        const matches = await ProductsService.getOptions(companyA.id, { q: ` ${sku.toUpperCase()} ` });
        assert.equal(matches.length, 20);
        assert.equal(matches[0]?.id, productA.id);
        const matchVariantSku = "true" as const;
        const exact = await ProductsService.getOptions(companyA.id, { q: ` ${sku.toUpperCase()} `, matchVariantSku });
        assert.deepEqual(exact[0]?.matchedVariant, {
          id: target.id, name: "Search target", sku, isActive: true,
        });
        assert.ok(exact.slice(1).every((result) => result.matchedVariant === null));
        const partial = await ProductsService.getOptions(companyA.id, { q: sku.slice(0, -1), matchVariantSku });
        assert.ok(partial.length > 0 && partial.every((product) => product.matchedVariant === null));
        assert.equal((await ProductsService.getOptions(companyA.id, { q: productA.name }))[0]?.id, productA.id);
        assert.equal((await ProductsService.getOptions(companyA.id, { q: productA.sku }))[0]?.id, productA.id);
        for (const q of [sku.replace("_", "X"), productB.sku, `foreign-${marker}`, `inactive-${marker}`, inactive.sku]) {
          assert.deepEqual(await ProductsService.getOptions(companyA.id, { q }), []);
        }
        const { id, name, hasLots } = productA;
        assert.deepEqual(await ProductsService.getOptions(companyA.id, { id }), [{ id, name, hasLots, sku: productA.sku, isActive: true }]);
        assert.deepEqual(await ProductsService.getOptions(companyA.id, { id: productB.id }), []);
        assert.equal((await ProductsService.getOptions(companyA.id, { id: inactive.id }))[0]?.isActive, false);

        const [retired, empty] = await db.insert(schema.productVariants).values([
          { name: "Retired with stock", sku: `retired_${marker}%`, companyId: companyA.id, productId: inactive.id, isActive: false },
          { name: "Variant without stock", sku: `no-stock-${marker}`, companyId: companyA.id, productId: inactive.id },
        ]).returning();
        assert.ok(retired && empty);
        const [balance] = await db.insert(schema.stock).values({
          companyId: companyA.id, warehouseId: warehouseA.id, productId: inactive.id, variantId: retired.id, quantity: 1,
        }).returning();
        assert.ok(balance);
        const originSearch = { q: retired.sku, warehouseId: warehouseA.id };
        const retiredMatch = await ProductsService.getOptions(companyA.id, { ...originSearch, matchVariantSku });
        assert.equal(retiredMatch[0]?.id, inactive.id);
        assert.deepEqual(retiredMatch[0]?.matchedVariant, {
          id: retired.id, name: retired.name, sku: retired.sku, isActive: false,
        });
        assert.deepEqual(await ProductsService.getOptions(companyA.id, { ...originSearch, warehouseId: warehouseB.id, matchVariantSku }), []);
        assert.deepEqual(await ProductsService.getOptions(companyA.id, { ...originSearch, q: empty.sku, matchVariantSku }), []);
        assert.deepEqual(await ProductsService.getOptions(companyA.id, { q: retired.sku }), []);
        assert.equal((await ProductsService.getOptions(companyA.id, { q: retired.sku, includeInactive: "true" }))[0]?.id, inactive.id);
        const variantOptions = await ProductVariantsService.getOptionsByProduct(inactive.id, companyA.id, {
          warehouseId: warehouseA.id, selectedId: empty.id,
        });
        assert.deepEqual(variantOptions.map(({ id, selectable }) => ({ id, selectable })), [
          { id: retired.id, selectable: true }, { id: empty.id, selectable: false },
        ]);
        assert.deepEqual(await ProductVariantsService.getOptionsByProduct(inactive.id, companyA.id, { warehouseId: warehouseB.id }), []);
        const countVariants = await ProductVariantsService.getOptionsByProduct(inactive.id, companyA.id, { includeInactive: "true" });
        assert.ok(countVariants.find(({ id }) => id === retired.id)?.selectable);
        await db.insert(schema.productVariants).values({
          name: "Ambiguous SKU match", sku: sku.toUpperCase(), companyId: companyA.id, productId: productA.id,
        });
        const ambiguous = await ProductsService.getOptions(companyA.id, { q: sku, matchVariantSku });
        assert.equal(ambiguous[0]?.id, productA.id);
        assert.equal(ambiguous[0]?.matchedVariant, null);
        await client.query("delete from stock where id=$1", [balance.id]);
      }
      const [sourceStock] = await db.insert(schema.stock).values({
        companyId: companyA.id, productId: productA.id, variantId: variantA.id, warehouseId: warehouseA.id, quantity: 10,
      }).returning();
      assert.ok(sourceStock);
      const [optionB] = await db.insert(schema.productOptions).values({ name: `Option B ${marker}`, companyId: companyB.id, productId: productB.id }).returning();
      assert.ok(optionB);
      const [optionValueB] = await db.insert(schema.productOptionValues).values({ value: `Value B ${marker}`, companyId: companyB.id, optionId: optionB.id }).returning();
      assert.ok(optionValueB);
      const [lotB] = await db.insert(schema.lots).values({
        companyId: companyB.id, productId: productB.id, variantId: variantB.id, warehouseId: warehouseB.id,
        lotNumber: `lot-${marker}`, initialQuantity: 10, currentQuantity: 10,
      }).returning();
      assert.ok(lotB);

      const productCountBefore = await db.select().from(schema.products).where((await import("drizzle-orm")).eq(schema.products.companyId, companyA.id));
      await assert.rejects(ProductsService.create(createProductSchema.parse({
        name: "Cross tenant", sku: `cross-${marker}`, categoryId: categoryB.id, unitOfMeasureId: unitA.id,
        hasVariants: false, hasLots: false, minStock: 0, maxStock: 1, costPriceCents: 1, salePriceCents: 1,
        isActive: true, tagIds: [tagB.id],
      }), companyA.id, userB.id), /Referencia no encontrada/);
      assert.equal((await db.select().from(schema.products).where((await import("drizzle-orm")).eq(schema.products.companyId, companyA.id))).length, productCountBefore.length);

      await assert.rejects(CategoriesService.create(createCategorySchema.parse({
        name: `Cross category ${marker}`, parentId: categoryB.id, tagIds: [tagB.id], isActive: true,
      }), companyA.id), /Referencia no encontrada/);
      {
        const createCategory = (name: string, references: { parentId?: string; tagIds?: string[] } = {}) =>
          CategoriesService.create({ name: `${name} ${marker}`, isActive: true, ...references }, companyA.id);
        const parent = await createCategory("Bulk parent", { tagIds: [tagA.id] });
        const child = await createCategory("Bulk child", { parentId: parent.id });
        const [linkedProduct] = await db.insert(schema.products).values({
          name: `Bulk product ${marker}`, sku: `bulk-${marker}`, companyId: companyA.id, categoryId: parent.id,
        }).returning();
        assert.ok(linkedProduct);
        const related = async () => (await client.query(
          `select child.parent_id, product.category_id,
                  exists(select 1 from taggings where company_id=$3 and entity_type=$4 and entity_id=$5 and tag_id=$6) as tagged
           from categories child cross join products product
           where child.id=$1 and product.id=$2`,
          [child.id, linkedProduct.id, companyA.id, TagEntityType.CATEGORY, parent.id, tagA.id]
        )).rows[0];

        await assert.rejects(CategoriesService.deleteMany([parent.id, categoryB.id], companyA.id), ConflictError);
        assert.deepEqual(await related(), { parent_id: parent.id, category_id: parent.id, tagged: true });
        assert.equal((await client.query("select id from categories where id=$1", [categoryB.id])).rowCount, 1);

        const [shared, left, right] = await Promise.all([
          createCategory("Shared category"), createCategory("First selection"), createCategory("Second selection"),
        ]);
        const attempts = await Promise.allSettled([
          CategoriesService.deleteMany([shared.id, left.id], companyA.id),
          CategoriesService.deleteMany([shared.id.toUpperCase(), right.id], companyA.id),
        ]);
        assert.equal(attempts.filter(({ status }) => status === "fulfilled").length, 1);
        const rejected = attempts.find(({ status }) => status === "rejected");
        assert.ok(rejected?.status === "rejected" && rejected.reason instanceof ConflictError);
        const remaining = attempts[0].status === "fulfilled" ? right : left;
        assert.deepEqual(
          (await client.query("select id from categories where id=any($1::uuid[])", [[shared.id, left.id, right.id]])).rows,
          [{ id: remaining.id }]
        );
        assert.equal((await CategoriesService.deleteMany(
          [parent.id, parent.id.toUpperCase(), remaining.id], companyA.id
        )).length, 2);
        assert.deepEqual(await related(), { parent_id: null, category_id: null, tagged: false });
        assert.equal((await client.query("select id from tags where id=$1", [tagA.id])).rowCount, 1);
      }
      await assert.rejects(ProductOptionsService.create(productB.id, createProductOptionSchema.parse({ name: "Cross option", values: ["x"] }), companyA.id), /Referencia no encontrada/);
      await assert.rejects(ProductVariantsService.create(productA.id, createProductVariantSchema.parse({
        sku: `cross-variant-${marker}`, name: "Cross variant", costPriceCents: 1, salePriceCents: 1, isActive: true,
        optionValueIds: [optionValueB.id],
      }), companyA.id), /Referencia no encontrada/);
      await db.insert(schema.variantValues).values({
        companyId: companyB.id, variantId: variantA.id, optionValueId: optionValueB.id,
      });
      const variantUpdate = {
        sku: `va-${marker}`, name: `Variant A ${marker}`, costPriceCents: 1, salePriceCents: 1, isActive: true,
      };
      await assert.rejects(ProductVariantsService.update(variantA.id, updateProductVariantSchema.parse({
        ...variantUpdate, optionValueIds: [optionValueB.id],
      }), companyA.id), /Referencia no encontrada/);
      await ProductVariantsService.update(variantA.id, updateProductVariantSchema.parse({
        ...variantUpdate, optionValueIds: [],
      }), companyA.id);
      assert.equal((await db.select().from(schema.variantValues).where((await import("drizzle-orm")).and(
        (await import("drizzle-orm")).eq(schema.variantValues.variantId, variantA.id),
        (await import("drizzle-orm")).eq(schema.variantValues.companyId, companyB.id),
      ))).length, 1);

      const optionA = await ProductOptionsService.create(productA.id, createProductOptionSchema.parse({
        name: `Option A ${marker}`, values: [`Value A1 ${marker}`, `Value A2 ${marker}`],
      }), companyA.id);
      await assert.rejects(ProductVariantsService.create(productA.id, createProductVariantSchema.parse({
        sku: `duplicate-option-${marker}`, name: "Duplicate option values", costPriceCents: 1,
        salePriceCents: 1, isActive: true, optionValueIds: optionA.values.map(({ id }) => id),
      }), companyA.id), /Referencia no encontrada/);
      await ProductVariantsService.create(productA.id, createProductVariantSchema.parse({
        sku: `single-option-${marker}`, name: "Single option value", costPriceCents: 1,
        salePriceCents: 1, isActive: true, optionValueIds: [optionA.values[0]!.id],
      }), companyA.id);
      await assert.rejects(ProductOptionsService.update(optionA.id, {
        name: "No se debe guardar", values: [optionA.values[1]!.value, "Tampoco se debe guardar"],
        expectedUpdatedAt: optionA.updatedAt.toISOString(),
      }, companyA.id), (error) => error instanceof ConflictError && error.message.includes(`«${optionA.values[0]!.value}»`));
      const retainedOption = (await ProductOptionsService.getAllByProduct(productA.id, companyA.id))
        .find(({ id }) => id === optionA.id);
      assert.equal(retainedOption?.name, optionA.name);
      assert.deepEqual(retainedOption?.updatedAt, optionA.updatedAt);
      assert.deepEqual(retainedOption?.values.map(({ id }) => id).sort(), optionA.values.map(({ id }) => id).sort());
      await assert.rejects(ProductOptionsService.delete(optionA.id, companyA.id), /No se puede eliminar una opción usada por variantes/);

      {
        const { eq, inArray } = await import("drizzle-orm");
        const localValue = optionA.values[0]!.id;
        const batchVariant = { ...variantUpdate, sku: `batch-${marker}`, optionValueIds: [localValue] };
        const retrySku = `batch-retry-${marker}`;
        for (const optionValueIds of [optionA.values.map(({ id }) => id), [optionValueB.id]]) {
          await assert.rejects(ProductVariantsService.bulkCreate(productA.id, {
            variants: [batchVariant, { ...batchVariant, sku: retrySku, optionValueIds }],
          }, companyA.id), /Referencia no encontrada/);
        }
        await assert.rejects(ProductVariantsService.bulkCreate(productA.id, {
          variants: [batchVariant, { ...batchVariant, sku: variantUpdate.sku }],
        }, companyA.id), /ya está en uso/);
        assert.equal((await db.select().from(schema.productVariants)
          .where(eq(schema.productVariants.sku, batchVariant.sku))).length, 0);

        const created = await ProductVariantsService.bulkCreate(productA.id, {
          variants: [batchVariant, { ...batchVariant, sku: retrySku, optionValueIds: [localValue.toUpperCase()] }],
        }, companyA.id);
        assert.deepEqual(created.map(({ sku }) => sku), [batchVariant.sku, retrySku]);
        const associations = await db.select().from(schema.variantValues)
          .where(inArray(schema.variantValues.variantId, created.map(({ id }) => id)));
        assert.equal(associations.length, 2);
        assert.ok(associations.every(({ companyId, optionValueId }) => companyId === companyA.id && optionValueId === localValue));
      }

      {
        const { eq, inArray } = await import("drizzle-orm");
        const addOption = (name: string) => ProductOptionsService.create(productA.id, {
          name: `${name} ${marker}`,
          values: ["uno", "dos"],
        }, companyA.id);
        const freeOption = await addOption("Free option");
        const legacyOption = await addOption("Legacy option");
        const legacyValue = legacyOption.values[0]!;
        await db.insert(schema.variantValues).values({
          companyId: companyB.id,
          variantId: variantB.id,
          optionValueId: legacyValue.id,
        });
        await assert.rejects(
          ProductOptionsService.update(legacyOption.id, {
            name: legacyOption.name,
            values: [legacyOption.values[1]!.value],
          }, companyA.id),
          /No se puede eliminar un valor usado por variantes/
        );
        const mixedSelections = [
          { blockedId: optionA.id, message: /usada por variantes/ },
          { blockedId: legacyOption.id, message: /referencias incompatibles/ },
          { blockedId: optionB.id, message: /no están disponibles/ },
        ];
        for (const { blockedId, message } of mixedSelections) {
          const ids = [freeOption.id, blockedId];
          await assert.rejects(ProductOptionsService.deleteMany(ids, companyA.id), message);
          assert.equal((await db.select().from(schema.productOptions)
            .where(inArray(schema.productOptions.id, ids))).length, 2);
        }
        assert.equal((await db.select().from(schema.variantValues)
          .where(eq(schema.variantValues.optionValueId, legacyValue.id))).length, 1);
        assert.equal((await ProductOptionsService.deleteMany(
          [freeOption.id, freeOption.id.toUpperCase()], companyA.id
        )).length, 1);
        assert.equal((await db.select().from(schema.productOptionValues)
          .where(eq(schema.productOptionValues.optionId, freeOption.id))).length, 0);

        const firstRaceOption = await addOption("First race option");
        const secondRaceOption = await addOption("Second race option");
        const raceIds = [firstRaceOption.id, secondRaceOption.id];
        const [createVariant, deleteOptions] = await Promise.allSettled([
          ProductVariantsService.create(productA.id, {
            sku: `race-option-${marker}`,
            name: "Variant with a concurrently removed option",
            costPriceCents: 1,
            salePriceCents: 1,
            isActive: true,
            optionValueIds: [firstRaceOption.values[0]!.id],
          }, companyA.id),
          ProductOptionsService.deleteMany(raceIds, companyA.id),
        ]);
        assert.notEqual(createVariant.status, deleteOptions.status);
        const optionsRemaining = await db.select().from(schema.productOptions)
          .where(inArray(schema.productOptions.id, raceIds));
        assert.equal(optionsRemaining.length, createVariant.status === "fulfilled" ? 2 : 0);
        if (deleteOptions.status === "rejected")
          assert.match(String(deleteOptions.reason), /usada por variantes/);
        if (createVariant.status === "rejected")
          assert.match(String(createVariant.reason), /Referencia no encontrada/);
      }

      await assert.rejects(ProductsService.update(productA.id, updateProductSchema.parse({
        name: productA.name, sku: productA.sku, hasVariants: false, hasLots: true,
        minStock: 0, maxStock: 1, costPriceCents: 1, salePriceCents: 1, isActive: true,
      }), companyA.id, userA.id), /saldos incompatibles/);
      assert.equal((await ProductsService.getById(productA.id, companyA.id)).hasLots, false);

      const [raceProduct] = await db.insert(schema.products).values({
        name: `Lots race ${marker}`, sku: `lots-race-${marker}`, companyId: companyA.id,
      }).returning();
      const [raceVariant] = await db.insert(schema.productVariants).values({
        name: `Lots race variant ${marker}`, sku: `lots-race-variant-${marker}`,
        companyId: companyA.id, productId: raceProduct!.id,
      }).returning();
      const concurrentConfig = ProductsService.update(raceProduct!.id, updateProductSchema.parse({
        name: raceProduct!.name, sku: raceProduct!.sku, hasVariants: false, hasLots: true,
        minStock: 0, maxStock: 1, costPriceCents: 1, salePriceCents: 1, isActive: true,
      }), companyA.id, userA.id);
      const concurrentEntry = MovementsService.create(createMovementSchema.parse({
        type: MovementType.ENTRY, reason: MovementReason.PURCHASE,
        warehouseDestinationId: warehouseA.id,
        items: [{ productId: raceProduct!.id, variantId: raceVariant!.id, quantity: 1 }],
      }), companyA.id, userA.id);
      const [configRace, movementRace] = await Promise.allSettled([
        concurrentConfig,
        concurrentEntry,
      ]);
      const configWon = configRace.status === "fulfilled";
      const movementWon = movementRace.status === "fulfilled";
      assert.notEqual(configWon, movementWon, "the product lock must serialize the configuration and movement");
      const [raceProductAfter] = await db.select({ hasLots: schema.products.hasLots })
        .from(schema.products).where((await import("drizzle-orm")).eq(schema.products.id, raceProduct!.id));
      const [raceStockAfter] = await db.select({ quantity: schema.stock.quantity })
        .from(schema.stock).where((await import("drizzle-orm")).and(
          (await import("drizzle-orm")).eq(schema.stock.productId, raceProduct!.id),
          (await import("drizzle-orm")).eq(schema.stock.warehouseId, warehouseA.id),
        ));
      const raceLotsAfter = await db.select().from(schema.lots)
        .where((await import("drizzle-orm")).eq(schema.lots.productId, raceProduct!.id));
      assert.equal(raceProductAfter?.hasLots, configWon);
      assert.equal(raceStockAfter?.quantity ?? 0, movementWon ? 1 : 0);
      assert.equal(raceLotsAfter.length, 0);

      await assert.rejects(LotsService.create(createLotSchema.parse({
        productId: productA.id, variantId: variantB.id, warehouseId: warehouseA.id, lotNumber: `cross-${marker}`,
        manufactureDate: null, expirationDate: null,
      }), companyA.id), /Referencia no encontrada/);
      await assert.rejects(LotsService.create(createLotSchema.parse({
        productId: productA.id, variantId: variantA.id, warehouseId: warehouseB.id, lotNumber: `cross-warehouse-${marker}`,
        manufactureDate: null, expirationDate: null,
      }), companyA.id), /Referencia no encontrada/);
      await assert.rejects(StocksService.adjust(adjustStockSchema.parse({
       productId: productA.id, variantId: variantB.id, warehouseId: warehouseA.id, quantity: 1, reservedQuantity: 0,
       }), companyA.id, userB.id), /Stock no encontrado/);
      await assert.rejects(StocksService.adjust(adjustStockSchema.parse({
        productId: productA.id, variantId: variantA.id, warehouseId: warehouseB.id, quantity: 1, reservedQuantity: 0,
       }), companyA.id, userB.id), /Stock no encontrado/);
      await assert.rejects(StocksService.transfer(transferStockSchema.parse({
        productId: productA.id, variantId: variantA.id, fromWarehouseId: warehouseA.id,
        toWarehouseId: warehouseB.id, quantity: 1,
       }), companyA.id, userB.id), { code: "MOVEMENT_WAREHOUSE_DESTINATION_UNAVAILABLE" });
      assert.equal((await StocksService.getById(sourceStock.id, companyA.id)).quantity, 10);
      await assert.rejects(ProductSuppliersService.create(productA.id, createProductSupplierSchema.parse({ supplierId: supplierB.id }), companyA.id), /Producto o proveedor no encontrado/);
      await assert.rejects(ProductSuppliersService.create(productB.id, createProductSupplierSchema.parse({ supplierId: supplierA.id }), companyA.id), /Producto o proveedor no encontrado/);
      const [association] = await db.insert(schema.productSuppliers).values({
        companyId: companyA.id, productId: productA.id, supplierId: supplierA.id,
      }).returning();
      assert.ok(association);
      await assert.rejects(ProductSuppliersService.update(association.id, updateProductSupplierSchema.parse({ supplierId: supplierB.id }), companyA.id), /Proveedor del producto no encontrado/);
      assert.equal((await db.select().from(schema.productSuppliers).where((await import("drizzle-orm")).eq(schema.productSuppliers.id, association.id)))[0]?.supplierId, supplierA.id);

      {
        const { eq } = await import("drizzle-orm");
        const [spareSupplier, inactiveSupplier, replacementSupplier] = await db.insert(schema.suppliers)
          .values([
            { companyId: companyA.id, name: `Spare supplier ${marker}` },
            { companyId: companyA.id, name: `Inactive supplier ${marker}`, isActive: false },
            { companyId: companyA.id, name: `Replacement supplier ${marker}` },
          ])
          .returning();
        assert.ok(spareSupplier && inactiveSupplier && replacementSupplier);
        const options = await ProductSuppliersService.getAvailableSuppliers(productA.id, companyA.id);
        assert.ok(options.some(({ id, name }) => id === spareSupplier.id && name === spareSupplier.name));
        assert.ok(options.every(({ id }) => ![supplierA.id, supplierB.id, inactiveSupplier.id].includes(id)));
        assert.deepEqual(await ProductSuppliersService.getAvailableSuppliers(productB.id, companyA.id), []);
        const inactiveConflict = (error: unknown) =>
          error instanceof ConflictError && /ya no está activo/.test(error.message);
        await assert.rejects(
          ProductSuppliersService.create(productA.id, { supplierId: inactiveSupplier.id }, companyA.id),
          inactiveConflict
        );
        const attempts = await Promise.allSettled([1, 2].map((leadTimeDays) =>
          ProductSuppliersService.create(productA.id, { supplierId: spareSupplier.id, leadTimeDays }, companyA.id)
        ));
        const localLink = attempts.find((result) => result.status === "fulfilled")?.value;
        const duplicate = attempts.find((result) => result.status === "rejected")?.reason;
        assert.ok(localLink);
        assert.ok(duplicate instanceof ConflictError);
        assert.ok((await ProductSuppliersService.getAvailableSuppliers(productA.id, companyA.id))
          .every(({ id }) => id !== spareSupplier.id));
        await assert.rejects(
          ProductSuppliersService.update(localLink.id, { supplierId: supplierA.id, leadTimeDays: 3 }, companyA.id),
          ConflictError
        );
        await assert.rejects(
          ProductSuppliersService.update(localLink.id, { supplierId: inactiveSupplier.id, leadTimeDays: 3 }, companyA.id),
          inactiveConflict
        );
        const [savedLink] = await db.select().from(schema.productSuppliers).where(eq(schema.productSuppliers.id, localLink.id));
        assert.deepEqual(savedLink, localLink);
        await db.update(schema.suppliers).set({ isActive: false }).where(eq(schema.suppliers.id, spareSupplier.id));
        const historical = await ProductSuppliersService.update(localLink.id, { lastPriceCents: 1250 }, companyA.id);
        assert.equal(historical.supplierId, spareSupplier.id);
        assert.equal(historical.lastPriceCents, 1250);
        assert.equal((await ProductSuppliersService.update(localLink.id, {
          supplierId: spareSupplier.id.toUpperCase(), leadTimeDays: 2,
        }, companyA.id)).supplierId, spareSupplier.id);
        await ProductSuppliersService.update(localLink.id, { supplierId: replacementSupplier.id }, companyA.id);
        const revised = await ProductSuppliersService.update(localLink.id, { leadTimeDays: 4 }, companyA.id);
        assert.equal(revised.supplierId, replacementSupplier.id);
        assert.equal(revised.lastPriceCents, 1250);
        const foreignLink = await ProductSuppliersService.create(productB.id, { supplierId: supplierB.id }, companyB.id);
        for (const unavailableId of [randomUUID(), foreignLink.id]) {
          await assert.rejects(
            ProductSuppliersService.deleteMany([localLink.id, unavailableId], companyA.id),
            /no están disponibles/
          );
          assert.equal((await db.select().from(schema.productSuppliers)
            .where(eq(schema.productSuppliers.id, localLink.id))).length, 1);
        }
        assert.deepEqual((await ProductSuppliersService.deleteMany([localLink.id], companyA.id))
          .map(({ id }) => id), [localLink.id]);
        assert.ok((await ProductSuppliersService.getAvailableSuppliers(productA.id, companyA.id))
          .some(({ id }) => id === replacementSupplier.id));
        assert.equal((await db.select().from(schema.suppliers)
          .where(eq(schema.suppliers.id, spareSupplier!.id))).length, 1);
        assert.equal((await db.select().from(schema.productSuppliers)
          .where(eq(schema.productSuppliers.id, foreignLink.id))).length, 1);
      }

      const [movementA] = await db.insert(schema.movements).values({ companyId: companyA.id, type: MovementType.ENTRY, reason: MovementReason.PURCHASE }).returning();
      const [movementB] = await db.insert(schema.movements).values({ companyId: companyB.id, type: MovementType.ENTRY, reason: MovementReason.PURCHASE }).returning();
      assert.ok(movementA && movementB);
      await db.update(schema.movements).set({
        warehouseOriginId: warehouseB.id,
        responsibleUserId: userB.id,
      }).where((await import("drizzle-orm")).eq(schema.movements.id, movementA.id));
      const movementCountBefore = await db.select().from(schema.movements).where((await import("drizzle-orm")).eq(schema.movements.companyId, companyA.id));
      const kardexCountBefore = await db.select().from(schema.kardex).where((await import("drizzle-orm")).eq(schema.kardex.companyId, companyA.id));
      await assert.rejects(MovementsService.create(createMovementSchema.parse({
        type: MovementType.ENTRY, reason: MovementReason.PURCHASE, warehouseDestinationId: warehouseA.id,
        items: [
          { productId: productA.id, variantId: variantA.id, quantity: 1 },
          { productId: productA.id, variantId: variantB.id, quantity: 1 },
        ],
      }), companyA.id, randomUUID()), {
        code: "UNAVAILABLE_MOVEMENT_CATALOG",
        selection: { code: "UNAVAILABLE_MOVEMENT_CATALOG", field: "variantId", productId: productA.id, variantId: variantB.id },
      });
      await assert.rejects(MovementsService.create(createMovementSchema.parse({
        type: MovementType.ENTRY, reason: MovementReason.PURCHASE, warehouseDestinationId: warehouseB.id,
        items: [{ productId: productA.id, variantId: variantA.id, quantity: 1 }],
      }), companyA.id, randomUUID()), { code: "MOVEMENT_WAREHOUSE_DESTINATION_UNAVAILABLE" });
      assert.equal((await db.select().from(schema.movements).where((await import("drizzle-orm")).eq(schema.movements.companyId, companyA.id))).length, movementCountBefore.length);
      assert.equal((await StocksService.getById(sourceStock.id, companyA.id)).quantity, 10);
      assert.equal((await db.select().from(schema.kardex).where((await import("drizzle-orm")).eq(schema.kardex.companyId, companyA.id))).length, kardexCountBefore.length);

      const adjustInput = (quantity: number, reservedQuantity = 0) =>
        adjustStockSchema.parse({
          productId: productA.id,
          variantId: variantA.id,
          warehouseId: warehouseA.id,
          quantity,
          reservedQuantity,
        });
      const stockQuantity = async (warehouseId: string) => {
        const [row] = await db.select({ quantity: schema.stock.quantity })
          .from(schema.stock)
          .where((await import("drizzle-orm")).and(
            (await import("drizzle-orm")).eq(schema.stock.companyId, companyA.id),
            (await import("drizzle-orm")).eq(schema.stock.productId, productA.id),
            (await import("drizzle-orm")).eq(schema.stock.variantId, variantA.id),
            (await import("drizzle-orm")).eq(schema.stock.warehouseId, warehouseId),
          ));
        return row?.quantity ?? 0;
      };
      const countCompanyMovements = async () =>
        (await db.select().from(schema.movements).where(
          (await import("drizzle-orm")).eq(schema.movements.companyId, companyA.id)
        )).length;
      const countCompanyKardex = async () =>
        (await db.select().from(schema.kardex).where(
          (await import("drizzle-orm")).eq(schema.kardex.companyId, companyA.id)
        )).length;

      assert.throws(() => adjustStockSchema.parse({
        productId: productA.id, variantId: variantA.id, warehouseId: warehouseA.id,
        quantity: 1.5, reservedQuantity: 0,
      }));
      assert.throws(() => transferStockSchema.parse({
        productId: productA.id, variantId: variantA.id, fromWarehouseId: warehouseA.id,
        toWarehouseId: warehouseA2.id, quantity: 1.5,
      }));
      assert.throws(() => createMovementSchema.parse({
        type: MovementType.EXIT, reason: MovementReason.SALE,
        warehouseOriginId: warehouseA.id,
        items: [{ productId: productA.id, variantId: variantA.id, quantity: 1.5 }],
      }));
      const [legacyValueProduct] = await db.insert(schema.products).values({
        name: `Legacy value ${marker}`, sku: `legacy-value-${marker}`, companyId: companyA.id,
      }).returning();
      const [legacyValueVariant] = await db.insert(schema.productVariants).values({
        name: `Legacy value variant ${marker}`, sku: `legacy-value-variant-${marker}`,
        companyId: companyA.id, productId: legacyValueProduct!.id,
      }).returning();
      await db.insert(schema.stock).values({
        companyId: companyA.id, productId: legacyValueProduct!.id,
        variantId: legacyValueVariant!.id, warehouseId: warehouseA.id, quantity: 3,
      });
      const [legacyMovement] = await db.insert(schema.movements).values({
        companyId: companyA.id,
        responsibleUserId: userA.id,
        type: MovementType.ENTRY,
        reason: MovementReason.PURCHASE,
        warehouseDestinationId: warehouseA.id,
      }).returning();
      const [legacyItem] = await db.insert(schema.movementItems).values({
        companyId: companyA.id,
        movementId: legacyMovement!.id,
        productId: legacyValueProduct!.id,
        variantId: legacyValueVariant!.id,
        quantity: 3,
        unitCostCents: 0,
      }).returning();
      await db.insert(schema.kardex).values({
        companyId: companyA.id,
        movementId: legacyMovement!.id,
        movementItemId: legacyItem!.id,
        productId: legacyValueProduct!.id,
        variantId: legacyValueVariant!.id,
        warehouseId: warehouseA.id,
        type: MovementType.ENTRY,
        reason: MovementReason.PURCHASE,
        entryQuantity: 3,
        balanceQuantity: 3,
      });
      const beforeLegacyCostExit = await countCompanyMovements();
      await assert.rejects(MovementsService.create(createMovementSchema.parse({
        type: MovementType.EXIT,
        reason: MovementReason.SALE,
        warehouseOriginId: warehouseA.id,
        items: [{
          productId: legacyValueProduct!.id,
          variantId: legacyValueVariant!.id,
          quantity: 1,
          unitCostCents: 1.5,
        }],
      }), companyA.id, userA.id), /sin secuencia y saldo monetario inicial aprobado/);
      await assert.rejects(MovementsService.create(createMovementSchema.parse({
        type: MovementType.ENTRY,
        reason: MovementReason.PURCHASE,
        warehouseDestinationId: warehouseA.id,
        items: [{
          productId: legacyValueProduct!.id,
          variantId: legacyValueVariant!.id,
          quantity: 1,
          unitCostCents: 1.5,
        }],
      }), companyA.id, userA.id), /sin secuencia y saldo monetario inicial aprobado/);
      const [legacyValueStock] = await db.select({ quantity: schema.stock.quantity })
        .from(schema.stock)
        .where((await import("drizzle-orm")).eq(schema.stock.productId, legacyValueProduct!.id));
      assert.equal(legacyValueStock?.quantity, 3);
      assert.equal(await countCompanyMovements(), beforeLegacyCostExit);
      const diagnosticsBefore = await KardexService.getDiagnostics(companyA.id, {
        page: 1,
        perPage: 100,
      });
      assert.ok(
        (diagnosticsBefore.data as Array<{ code: string }>).some(
          (entry) => entry.code === "legacy_kardex_sequence"
        )
      );
      assert.equal(await countCompanyMovements(), beforeLegacyCostExit);

      const [orderedProduct] = await db.insert(schema.products).values({
        name: `Sequence order ${marker}`, sku: `sequence-order-${marker}`, companyId: companyA.id,
      }).returning();
      const [orderedVariant] = await db.insert(schema.productVariants).values({
        name: `Sequence order variant ${marker}`, sku: `sequence-order-variant-${marker}`,
        companyId: companyA.id, productId: orderedProduct!.id,
      }).returning();
      const createOrderedEntry = (quantity: number) => createMovementSchema.parse({
        type: MovementType.ENTRY,
        reason: MovementReason.PURCHASE,
        warehouseDestinationId: warehouseA.id,
        items: [{ productId: orderedProduct!.id, variantId: orderedVariant!.id, quantity }],
      });
      await MovementsService.create(createMovementSchema.parse({
        type: MovementType.ENTRY,
        reason: MovementReason.PURCHASE,
        warehouseDestinationId: warehouseA.id,
        items: [
          { productId: orderedProduct!.id, variantId: orderedVariant!.id, quantity: 2 },
          { productId: orderedProduct!.id, variantId: orderedVariant!.id, quantity: 3 },
        ],
      }), companyA.id, userA.id);
      let orderedEntries = await db.select().from(schema.kardex).where(
        (await import("drizzle-orm")).eq(schema.kardex.productId, orderedProduct!.id)
      ).orderBy((await import("drizzle-orm")).asc(schema.kardex.sequence));
      assert.deepEqual(orderedEntries.map(({ sequence, balanceQuantity }) => [sequence, balanceQuantity]), [
        [1, 2],
        [2, 5],
      ]);
      await db.update(schema.kardex).set({ createdAt: new Date("2000-01-01T00:00:00Z") })
        .where((await import("drizzle-orm")).and(
          (await import("drizzle-orm")).eq(schema.kardex.productId, orderedProduct!.id),
          (await import("drizzle-orm")).eq(schema.kardex.sequence, 2),
        ));
      await db.update(schema.kardex).set({ createdAt: new Date("2099-01-01T00:00:00Z") })
        .where((await import("drizzle-orm")).and(
          (await import("drizzle-orm")).eq(schema.kardex.productId, orderedProduct!.id),
          (await import("drizzle-orm")).eq(schema.kardex.sequence, 1),
        ));
      assert.deepEqual(
        (await KardexService.getProductHistory(orderedProduct!.id, companyA.id))
          .map(({ sequence }) => sequence),
        [2, 1]
      );
      await Promise.all([
        MovementsService.create(createOrderedEntry(1), companyA.id, userA.id),
        MovementsService.create(createOrderedEntry(1), companyA.id, userA.id),
      ]);
      orderedEntries = await db.select().from(schema.kardex).where(
        (await import("drizzle-orm")).eq(schema.kardex.productId, orderedProduct!.id)
      ).orderBy((await import("drizzle-orm")).asc(schema.kardex.sequence));
      assert.deepEqual(orderedEntries.map(({ sequence, balanceQuantity }) => [sequence, balanceQuantity]), [
        [1, 2],
        [2, 5],
        [3, 6],
        [4, 7],
      ]);
      await db.update(schema.kardex).set({ createdAt: new Date("2098-01-01T00:00:00Z") })
        .where((await import("drizzle-orm")).and(
          (await import("drizzle-orm")).eq(schema.kardex.productId, orderedProduct!.id),
          (await import("drizzle-orm")).eq(schema.kardex.sequence, 3),
        ));
      await db.update(schema.kardex).set({ createdAt: new Date("2001-01-01T00:00:00Z") })
        .where((await import("drizzle-orm")).and(
          (await import("drizzle-orm")).eq(schema.kardex.productId, orderedProduct!.id),
          (await import("drizzle-orm")).eq(schema.kardex.sequence, 4),
        ));
      assert.deepEqual(
        (await KardexService.getProductHistory(orderedProduct!.id, companyA.id))
          .map(({ sequence }) => sequence),
        [4, 3, 2, 1]
      );
      const [legacyOrderedEntry] = await db.insert(schema.kardex).values({
        ...orderedEntries[0]!, id: undefined, sequence: null,
        createdAt: new Date("2099-01-01T00:00:00Z"),
      }).returning();
      const orderedHistory = kardexSearchParamsCache.parse({ kardexProductId: orderedProduct!.id });
      assert.deepEqual(
        (await KardexService.getAll(orderedHistory, companyA.id)).data.map(({ sequence }) => sequence),
        [4, 3, 2, 1, null]
      );
      const dateSort = (desc: boolean) => [{ id: "createdAt" as const, desc }];
      const firstDateIds = [orderedEntries[0]!.id, legacyOrderedEntry!.id].sort();
      const oldestPage = await KardexService.getAll({ ...orderedHistory, sort: dateSort(false) }, companyA.id);
      assert.deepEqual(oldestPage.data.map(({ id }) => id), [
        orderedEntries[1]!.id, orderedEntries[3]!.id, orderedEntries[2]!.id, ...firstDateIds,
      ]);
      const datePages = await Promise.all([1, 2, 3].map((page) => KardexService.getAll({
        ...orderedHistory, sort: dateSort(true), page, perPage: 2,
      }, companyA.id)));
      assert.deepEqual(datePages.flatMap(({ data }) => data.map(({ id }) => id)), [
        ...firstDateIds, orderedEntries[2]!.id, orderedEntries[3]!.id, orderedEntries[1]!.id,
      ]);
      const firstSequence = await KardexService.getAll({
        ...orderedHistory, sort: [{ id: "sequence", desc: false }],
      }, companyA.id);
      assert.deepEqual(firstSequence.data.map(({ sequence }) => sequence), [1, 2, 3, 4, null]);
      await db.delete(schema.kardex).where((await import("drizzle-orm")).eq(schema.kardex.id, legacyOrderedEntry!.id));

      const [costProduct] = await db.insert(schema.products).values({
        name: `Cost cents ${marker}`, sku: `cost-cents-${marker}`, companyId: companyA.id,
      }).returning();
      const [costVariant] = await db.insert(schema.productVariants).values({
        name: `Cost cents variant ${marker}`, sku: `cost-cents-variant-${marker}`,
        companyId: companyA.id, productId: costProduct!.id,
      }).returning();
      const createCostEntry = (quantity: number, unitCostCents?: number) => createMovementSchema.parse({
        type: MovementType.ENTRY,
        reason: MovementReason.PURCHASE,
        warehouseDestinationId: warehouseA.id,
        items: [{
          productId: costProduct!.id,
          variantId: costVariant!.id,
          quantity,
          unitCostCents,
        }],
      });
      await MovementsService.create(createCostEntry(2, 1.5), companyA.id, userA.id);
      await MovementsService.create(createCostEntry(1), companyA.id, userA.id);
      const costEntries = await db.select().from(schema.kardex).where(
        (await import("drizzle-orm")).eq(schema.kardex.productId, costProduct!.id)
      ).orderBy((await import("drizzle-orm")).asc(schema.kardex.sequence));
      assert.deepEqual(costEntries.map(({ unitCostCents, totalCostCents, balanceValueCents }) => [
        unitCostCents,
        totalCostCents,
        balanceValueCents,
      ]), [
        [150, BigInt(300), BigInt(300)],
        [0, BigInt(0), BigInt(300)],
      ]);
      await MovementsService.create(createMovementSchema.parse({
        type: MovementType.EXIT,
        reason: MovementReason.SALE,
        warehouseOriginId: warehouseA.id,
        items: [{
          productId: costProduct!.id,
          variantId: costVariant!.id,
          quantity: 1,
          unitCostCents: 1.5,
        }],
      }), companyA.id, userA.id);
      const [exitEntry] = await db.select().from(schema.kardex).where(
        (await import("drizzle-orm")).and(
          (await import("drizzle-orm")).eq(schema.kardex.productId, costProduct!.id),
          (await import("drizzle-orm")).eq(schema.kardex.warehouseId, warehouseA.id),
        )
      ).orderBy((await import("drizzle-orm")).desc(schema.kardex.sequence)).limit(1);
      assert.deepEqual(
        [exitEntry?.unitCostCents, exitEntry?.totalCostCents, exitEntry?.balanceValueCents],
        [100, BigInt(100), BigInt(200)]
      );
      const costTransfer = await MovementsService.create(createMovementSchema.parse({
        type: MovementType.TRANSFER,
        reason: MovementReason.MANUAL,
        warehouseOriginId: warehouseA.id,
        warehouseDestinationId: warehouseA2.id,
        items: [{
          productId: costProduct!.id,
          variantId: costVariant!.id,
          quantity: 1,
          unitCostCents: 1.5,
        }],
      }), companyA.id, userA.id);
      const transferEntries = await KardexService.getMovementHistory(costTransfer.id, companyA.id);
      assert.deepEqual(
        transferEntries.map(({ unitCostCents, totalCostCents, balanceValueCents }) => [
          unitCostCents,
          totalCostCents,
          balanceValueCents,
        ]),
        [[100, 100, 100], [100, 100, 100]]
      );
      const { and, eq, sql } = await import("drizzle-orm");
      const costQuery = movementItemsSearchParamsCache.parse({});
      const [valuedTransfer, capturedTransfer, foreignTransfer] = await Promise.all([
        MovementItemsService.getByMovement(costTransfer.id, costQuery, companyA.id, true),
        MovementItemsService.getByMovement(costTransfer.id, costQuery, companyA.id),
        MovementItemsService.getByMovement(costTransfer.id, costQuery, companyB.id, true),
      ]);
      assert.deepEqual(valuedTransfer.data.map((row) =>
        [row.unitCostCents, row.appliedUnitCostCents, row.appliedTotalCostCents]), [[150, 100, 100]]);
      assert.deepEqual(capturedTransfer.data.map((row) =>
        [row.unitCostCents, row.appliedUnitCostCents, row.appliedTotalCostCents]), [[150, null, null]]);
      assert.deepEqual(foreignTransfer.data, []);

      const [originCost] = await db.select().from(schema.kardex).where(and(
        eq(schema.kardex.movementId, costTransfer.id),
        eq(schema.kardex.warehouseId, warehouseA.id)
      ));
      assert.ok(originCost);
      const [duplicate] = await db.insert(schema.kardex)
        .values({ ...originCost, id: undefined, sequence: null })
        .returning({ id: schema.kardex.id });
      assert.ok(duplicate);
      try {
        const ambiguous = await MovementItemsService.getByMovement(costTransfer.id, costQuery, companyA.id, true);
        assert.deepEqual(ambiguous.data.map((row) =>
          [row.unitCostCents, row.appliedUnitCostCents, row.appliedTotalCostCents]), [[150, null, null]]);
      } finally {
        await db.delete(schema.kardex).where(eq(schema.kardex.id, duplicate.id));
      }
      await db.update(schema.stock).set({ quantity: 4 }).where(
        (await import("drizzle-orm")).eq(schema.stock.productId, costProduct!.id)
      );
      const diagnosticMovementCount = await countCompanyMovements();
      const firstDiagnosticPage = await KardexService.getDiagnostics(companyA.id, {
        page: 1,
        perPage: 1,
      });
      const secondDiagnosticPage = await KardexService.getDiagnostics(companyA.id, {
        page: 2,
        perPage: 1,
      });
      assert.ok(firstDiagnosticPage.pageCount >= 2);
      assert.ok(
        (secondDiagnosticPage.data as Array<{ code: string }>).some(
          (entry) => entry.code === "stock_kardex_quantity"
        )
      );
      const [stockAfterDiagnostics] = await db.select({ quantity: schema.stock.quantity })
        .from(schema.stock)
        .where((await import("drizzle-orm")).eq(schema.stock.productId, costProduct!.id));
      assert.equal(stockAfterDiagnostics?.quantity, 4);
      assert.equal(await countCompanyMovements(), diagnosticMovementCount);
      await assert.rejects(ProductsService.delete(costProduct!.id, companyA.id, userA.id), /Se conservó la selección/);
      await assert.rejects(ProductVariantsService.delete(costVariant!.id, companyA.id), /Se conservó la selección/);
      await assert.rejects(WarehousesService.delete(warehouseA.id, companyA.id));
      const [spareWarehouse] = await db.insert(schema.warehouses).values({
        companyId: companyA.id, name: `Libre para borrar ${marker}`,
      }).returning();
      assert.ok(spareWarehouse);
      await assert.rejects(WarehousesService.deleteMany([spareWarehouse.id, warehouseA.id], companyA.id), /Se conservó la selección/);
      await assert.rejects(WarehousesService.deleteMany([spareWarehouse.id, warehouseB.id], companyA.id), /no están disponibles/);
      assert.deepEqual((await WarehousesService.deleteMany([spareWarehouse.id], companyA.id)).map(({ id }) => id), [spareWarehouse.id]);

      {
        const { and, eq, inArray } = await import("drizzle-orm");
        const spareProducts = await db.insert(schema.products).values([1, 2].map((number) => ({
          companyId: companyA.id, name: `Catalog cleanup ${number} ${marker}`, sku: `cleanup-${number}-${marker}`,
        }))).returning();
        const spareIds = spareProducts.map(({ id }) => id);
        const productAudit = () => db.select({ entityId: schema.auditEvents.entityId })
          .from(schema.auditEvents).where(and(
            eq(schema.auditEvents.companyId, companyA.id), eq(schema.auditEvents.action, "delete"),
            inArray(schema.auditEvents.entityId, spareIds)
          ));

        await assert.rejects(ProductsService.deleteMany([...spareIds, costProduct!.id], companyA.id, userA.id), /Se conservó la selección/);
        await assert.rejects(ProductsService.deleteMany([...spareIds, productB.id], companyA.id, userA.id), /no están disponibles/);
        assert.deepEqual(await productAudit(), []);
        const deleted = await ProductsService.deleteMany([...spareIds, spareIds[0]!.toUpperCase()], companyA.id, userA.id);
        assert.deepEqual(deleted.map(({ id }) => id).sort(), spareIds.sort());
        assert.deepEqual((await productAudit()).map(({ entityId }) => entityId).sort(), spareIds);

        const [spareVariant] = await db.insert(schema.productVariants).values({
          companyId: companyA.id, productId: costProduct!.id, name: `Cleanup variant ${marker}`, sku: `cleanup-variant-${marker}`,
        }).returning();
        assert.ok(spareVariant);
        await assert.rejects(ProductVariantsService.deleteMany([spareVariant.id, costVariant!.id], companyA.id), /Se conservó la selección/);
        await assert.rejects(ProductVariantsService.deleteMany([spareVariant.id, variantB.id], companyA.id), /no están disponibles/);
        const deletedVariants = await ProductVariantsService.deleteMany([spareVariant.id], companyA.id);
        assert.deepEqual(deletedVariants.map(({ id }) => id), [spareVariant.id]);
        assert.equal((await KardexService.getMovementHistory(costTransfer.id, companyA.id)).length, transferEntries.length);
      }

      const zeroBaselineMovements = await countCompanyMovements();
      await StocksService.adjust(
        adjustStockSchema.parse({
          productId: productA.id, variantId: variantA.id, warehouseId: warehouseA2.id,
          quantity: 0, reservedQuantity: 0,
        }),
        companyA.id,
        userA.id
      );
      assert.equal(await stockQuantity(warehouseA2.id), 0);
      assert.equal(await countCompanyMovements(), zeroBaselineMovements);
      const adjustDestination = (quantity: number) => adjustStockSchema.parse({
        productId: productA.id,
        variantId: variantA.id,
        warehouseId: warehouseA2.id,
        quantity,
        reservedQuantity: 0,
      });
      await StocksService.adjust(adjustDestination(2), companyA.id, userA.id);
      assert.equal(await stockQuantity(warehouseA2.id), 2);
      await StocksService.adjust(adjustDestination(0), companyA.id, userA.id);
      assert.equal(await stockQuantity(warehouseA2.id), 0);

      const stockMovementCount = await countCompanyMovements();
      const stockKardexCount = await countCompanyKardex();
      const [stockSequenceBefore] = await db.select({ sequence: schema.stock.kardexSequence })
        .from(schema.stock)
        .where((await import("drizzle-orm")).and(
          (await import("drizzle-orm")).eq(schema.stock.productId, productA.id),
          (await import("drizzle-orm")).eq(schema.stock.warehouseId, warehouseA.id),
        ));
      await StocksService.adjust(adjustInput(12), companyA.id, userA.id);
      assert.equal(await stockQuantity(warehouseA.id), 12);
      assert.equal(await countCompanyMovements(), stockMovementCount + 1);
      assert.equal(await countCompanyKardex(), stockKardexCount + 1);
      const [increaseEntry] = await db.select().from(schema.kardex).where(
        (await import("drizzle-orm")).and(
          (await import("drizzle-orm")).eq(schema.kardex.productId, productA.id),
          (await import("drizzle-orm")).eq(schema.kardex.warehouseId, warehouseA.id),
        )
      ).orderBy((await import("drizzle-orm")).desc(schema.kardex.sequence)).limit(1);
      assert.equal(increaseEntry?.balanceQuantity, 12);
      assert.equal(increaseEntry?.sequence, (stockSequenceBefore?.sequence ?? 0) + 1);
      await StocksService.adjust(adjustInput(8), companyA.id, userA.id);
      assert.equal(await stockQuantity(warehouseA.id), 8);
      const [decreaseEntry] = await db.select().from(schema.kardex).where(
        (await import("drizzle-orm")).and(
          (await import("drizzle-orm")).eq(schema.kardex.productId, productA.id),
          (await import("drizzle-orm")).eq(schema.kardex.warehouseId, warehouseA.id),
        )
      ).orderBy((await import("drizzle-orm")).desc(schema.kardex.sequence)).limit(1);
      assert.equal(decreaseEntry?.balanceQuantity, 8);
      const afterDeltaMovements = await countCompanyMovements();
      const afterDeltaKardex = await countCompanyKardex();
      const [positionBeforeRollback] = await db.select({ id: schema.stock.id, sequence: schema.stock.kardexSequence })
        .from(schema.stock)
        .where((await import("drizzle-orm")).and(
          (await import("drizzle-orm")).eq(schema.stock.productId, productA.id),
          (await import("drizzle-orm")).eq(schema.stock.warehouseId, warehouseA.id),
        ));
      const stockVersion = async () => (await client.query<{ version: string }>(
        "select xmin::text AS version from stock where company_id=$1 and product_id=$2 and variant_id=$3 and warehouse_id=$4",
        [companyA.id, productA.id, variantA.id, warehouseA.id]
      )).rows[0]?.version;
      const beforeNoChange = await stockVersion();
      assert.ok(beforeNoChange);
      const unchanged = await StocksService.adjust(adjustInput(8), companyA.id, userA.id);
      assert.equal(unchanged.quantity, 8);
      assert.equal(unchanged.reservedQuantity, 0);
      assert.equal(await stockVersion(), beforeNoChange);
      assert.equal(await countCompanyMovements(), afterDeltaMovements);
      assert.equal(await countCompanyKardex(), afterDeltaKardex);

      const movementItemCount = (await db.select().from(schema.movementItems).where(
        (await import("drizzle-orm")).eq(schema.movementItems.companyId, companyA.id)
      )).length;
      assert.ok(positionBeforeRollback && positionBeforeRollback.sequence > 0);
      const stockPosition = (await import("drizzle-orm")).eq(schema.stock.id, positionBeforeRollback.id);
      // A stale stock sequence makes the next Kardex insert collide with the last recorded entry.
      const conflictingSequence = positionBeforeRollback.sequence - 1;
      await db.update(schema.stock).set({ kardexSequence: conflictingSequence }).where(stockPosition);
      try {
        await assert.rejects(
          StocksService.adjust(adjustInput(9), companyA.id, userA.id),
          (error) => getUniqueViolationConstraint(error) === "kardex_inventory_sequence_unique_idx"
        );
        const [rolledBack] = await db.select({
          quantity: schema.stock.quantity,
          sequence: schema.stock.kardexSequence,
        }).from(schema.stock).where(stockPosition);
        assert.deepEqual(rolledBack, { quantity: 8, sequence: conflictingSequence });
      } finally {
        await db.update(schema.stock).set({ kardexSequence: positionBeforeRollback.sequence }).where(stockPosition);
      }
      assert.equal(await countCompanyMovements(), afterDeltaMovements);
      assert.equal(await countCompanyKardex(), afterDeltaKardex);
      assert.equal((await db.select().from(schema.movementItems).where(
        (await import("drizzle-orm")).eq(schema.movementItems.companyId, companyA.id)
      )).length, movementItemCount);

      await StocksService.adjust(adjustInput(8, 6), companyA.id, userA.id);
      assert.throws(() => adjustInput(5, 6), /reservado no puede superar la cantidad/);
      const reservedLocation = { productId: productA.id, variantId: variantA.id, warehouseId: warehouseA.id };
      assert.deepEqual(await StocksService.getBalance(reservedLocation, companyA.id), {
        quantity: 8, reservedQuantity: 6, hasLots: false, transferableQuantity: 2,
      });
      await assert.rejects(StocksService.getBalance(reservedLocation, companyB.id), /no encontrado/);
      await assert.rejects(
        StocksService.getBalance({ ...reservedLocation, warehouseId: warehouseB.id }, companyA.id),
        /no encontrado/
      );
      const transferInput = (quantity: number) => transferStockSchema.parse({
        productId: productA.id,
        variantId: variantA.id,
        fromWarehouseId: warehouseA.id,
        toWarehouseId: warehouseA2.id,
        quantity,
      });
      const beforeReservedTransfer = await countCompanyMovements();
      await assert.rejects(MovementsService.create(createMovementSchema.parse({
        type: MovementType.EXIT,
        reason: MovementReason.SALE,
        warehouseOriginId: warehouseA.id,
        items: [{ productId: productA.id, variantId: variantA.id, quantity: 3 }],
      }), companyA.id, userA.id), /Stock insuficiente/);
      await assert.rejects(StocksService.transfer(
        transferInput(3), companyA.id, userA.id
      ), /Stock insuficiente/);
      assert.equal(await stockQuantity(warehouseA.id), 8);
      assert.equal(await stockQuantity(warehouseA2.id), 0);
      assert.equal(await countCompanyMovements(), beforeReservedTransfer);

      await StocksService.adjust(adjustInput(8, 3), companyA.id, userA.id);
      const parallelTransfers = await Promise.allSettled([
        StocksService.transfer(transferInput(4), companyA.id, userA.id),
        StocksService.transfer(transferInput(4), companyA.id, userA.id),
      ]);
      assert.equal(parallelTransfers.filter((result) => result.status === "fulfilled").length, 1);
      const transferMovement = parallelTransfers.find(
        (result) => result.status === "fulfilled"
      );
      assert.equal(transferMovement?.status === "fulfilled" && transferMovement.value.type, MovementType.TRANSFER);
      assert.equal(transferMovement?.status === "fulfilled" && transferMovement.value.warehouseOriginId, warehouseA.id);
      assert.equal(transferMovement?.status === "fulfilled" && transferMovement.value.warehouseDestinationId, warehouseA2.id);
      assert.equal(await stockQuantity(warehouseA.id), 4);
      assert.equal(await stockQuantity(warehouseA2.id), 4);

      const [adjustRaceProduct] = await db.insert(schema.products).values({
        companyId: companyA.id, name: `Concurrent adjustment ${marker}`, sku: `race-${marker}`,
      }).returning();
      assert.ok(adjustRaceProduct);
      const [adjustRaceVariant] = await db.insert(schema.productVariants).values({
        companyId: companyA.id, productId: adjustRaceProduct.id, name: `Race variant ${marker}`, sku: `race-variant-${marker}`,
      }).returning();
      assert.ok(adjustRaceVariant);
      const raceLocation = { productId: adjustRaceProduct.id, variantId: adjustRaceVariant.id, warehouseId: warehouseA.id };
      const raceEntry = (quantity: number) => createMovementSchema.parse({
        type: MovementType.ENTRY, reason: MovementReason.PURCHASE, warehouseDestinationId: warehouseA.id,
        items: [{ productId: adjustRaceProduct.id, variantId: adjustRaceVariant.id, quantity }],
      });
      await MovementsService.create(raceEntry(5), companyA.id, userA.id);
      let racingAdjustment: ReturnType<typeof StocksService.adjust> | undefined;
      const [racingMovement] = await Promise.allSettled([db.transaction(async (tx) => {
        const { rows: [backend] } = await tx.execute<{ pid: number }>(sql`SELECT pg_backend_pid() AS pid`);
        assert.ok(backend);
        await tx.select({ id: schema.products.id }).from(schema.products)
          .where(eq(schema.products.id, adjustRaceProduct.id)).for("update");
        racingAdjustment = StocksService.adjust(
          adjustStockSchema.parse({ ...raceLocation, quantity: 7, reservedQuantity: 2 }), companyA.id, userA.id
        );
        void racingAdjustment.catch(() => {});
        const deadline = Date.now() + 5_000;
        for (;;) {
          const { rows: [wait] } = await client.query<{ blocked: boolean }>(
            `SELECT EXISTS (SELECT 1 FROM pg_stat_activity
            WHERE datname = current_database() AND $1::integer = ANY(pg_blocking_pids(pid))) AS blocked`,
            [backend.pid]
          );
          if (wait?.blocked) break;
          assert.ok(Date.now() < deadline, "expected adjustment to wait for the locked product");
          await new Promise((resolve) => setTimeout(resolve, 20));
        }
        return MovementsService.createInTransaction(tx, raceEntry(1), companyA.id, userA.id);
      })]);
      assert.ok(racingAdjustment);
      const adjusted = await racingAdjustment;
      if (racingMovement.status === "rejected") throw racingMovement.reason;
      assert.equal(adjusted.quantity, 7);
      assert.equal(adjusted.reservedQuantity, 2);
      const beforeStaleAdjustment = await countCompanyMovements();
      const beforeStaleKardex = await countCompanyKardex();
      await assert.rejects(
        StocksService.adjust(adjustStockSchema.parse({
          ...raceLocation, quantity: 9, reservedQuantity: 2,
          expectedBalance: { quantity: 7, reservedQuantity: 0 },
        }), companyA.id, userA.id), { code: "STOCK_BALANCE_CHANGED", message: /El saldo cambió/ }
      );
      assert.deepEqual(await StocksService.getBalance(raceLocation, companyA.id), {
        quantity: 7, reservedQuantity: 2, hasLots: false, transferableQuantity: 5,
      });
      assert.equal(await countCompanyMovements(), beforeStaleAdjustment);
      assert.equal(await countCompanyKardex(), beforeStaleKardex);

      const [lotProduct] = await db.insert(schema.products).values({
        name: `Lot product ${marker}`, sku: `lot-${marker}`, companyId: companyA.id, hasLots: true,
      }).returning();
      assert.ok(lotProduct);
      const lotOptions = await ProductsService.getOptions(companyA.id, { hasLots: "true" });
      assert.ok(lotOptions.some(({ id }) => id === lotProduct.id));
      assert.ok(lotOptions.every(({ hasLots }) => hasLots));
      assert.deepEqual(await ProductsService.getOptions(companyA.id, { hasLots: "true", q: productA.sku }), []);
      assert.deepEqual(await ProductsService.getOptions(companyB.id, { hasLots: "true", q: lotProduct.sku }), []);
      const [lotVariant] = await db.insert(schema.productVariants).values({
        name: `Lot variant ${marker}`, sku: `lot-variant-${marker}`, companyId: companyA.id, productId: lotProduct.id,
      }).returning();
      assert.ok(lotVariant);
      const lotInput = {
        productId: lotProduct.id, variantId: lotVariant.id, warehouseId: warehouseA.id,
        lotNumber: `cycle-${marker}`, manufactureDate: null, expirationDate: null,
      };
      const emptyMetadataLot = await LotsService.create(createLotSchema.parse({
        ...lotInput, initialQuantity: 50, currentQuantity: 50,
      }), companyA.id);
      assert.equal(emptyMetadataLot.initialQuantity, 0);
      assert.equal(emptyMetadataLot.currentQuantity, 0);
      assert.equal((await db.select().from(schema.stock).where((await import("drizzle-orm")).eq(schema.stock.productId, lotProduct.id))).length, 0);
      await LotsService.delete(emptyMetadataLot.id, companyA.id);
      const metadataLot = await LotsService.create(createLotSchema.parse(lotInput), companyA.id);
      await assert.rejects(
        LotsService.create(createLotSchema.parse(lotInput), companyA.id),
        /Ya existe un lote con ese número para esta variante y almacén/
      );
      await assert.rejects(StocksService.adjust(adjustStockSchema.parse({
        productId: lotProduct.id, variantId: lotVariant.id, warehouseId: warehouseA.id,
        quantity: 5, reservedQuantity: 0,
       }), companyA.id, userA.id), /deben ajustarse mediante movimientos/);
      await assert.rejects(StocksService.transfer(transferStockSchema.parse({
        productId: lotProduct.id, variantId: lotVariant.id, fromWarehouseId: warehouseA.id,
        toWarehouseId: warehouseA2.id, quantity: 1,
      }), companyA.id, userA.id), /Stock insuficiente en lotes vigentes/);
      assert.equal((await db.select().from(schema.stock).where((await import("drizzle-orm")).eq(schema.stock.productId, lotProduct.id))).length, 0);
      const lotMovementCounts = async (): Promise<{ movements: number; kardex: number }> => ({
        movements: (await db.select().from(schema.movements).where((await import("drizzle-orm")).eq(schema.movements.companyId, companyA.id))).length,
        kardex: (await db.select().from(schema.kardex).where((await import("drizzle-orm")).eq(schema.kardex.companyId, companyA.id))).length,
      });

      const lotCountsBeforeInvalidReferences = await lotMovementCounts();
      const wrongWarehouseLot = await LotsService.create(createLotSchema.parse({
        ...lotInput, warehouseId: warehouseA2.id,
      }), companyA.id);
      assert.equal(wrongWarehouseLot.lotNumber, metadataLot.lotNumber);
      await assert.rejects(MovementsService.create(createMovementSchema.parse({
        type: MovementType.ENTRY, reason: MovementReason.PURCHASE, warehouseDestinationId: warehouseA.id,
        items: [{ productId: lotProduct.id, variantId: lotVariant.id, lotId: wrongWarehouseLot.id, quantity: 1 }],
      }), companyA.id, userB.id), /Lote no encontrado/);
      await assert.rejects(MovementsService.create(createMovementSchema.parse({
        type: MovementType.ENTRY, reason: MovementReason.PURCHASE, warehouseDestinationId: warehouseA.id,
        items: [{ productId: lotProduct.id, variantId: lotVariant.id, lotId: lotB.id, quantity: 1 }],
      }), companyA.id, userB.id), /Lote no encontrado/);
      assert.deepEqual(await lotMovementCounts(), lotCountsBeforeInvalidReferences);
      await LotsService.delete(wrongWarehouseLot.id, companyA.id);

      const beforeMissingLot = await lotMovementCounts();
      await assert.rejects(MovementsService.create(createMovementSchema.parse({
        type: MovementType.ENTRY, reason: MovementReason.PURCHASE, warehouseDestinationId: warehouseA.id,
        items: [{ productId: lotProduct.id, variantId: lotVariant.id, quantity: 8 }],
      }), companyA.id, userB.id), /Debe especificar un lote/);
      assert.deepEqual(await lotMovementCounts(), beforeMissingLot);

      await MovementsService.create(createMovementSchema.parse({
        type: MovementType.ENTRY, reason: MovementReason.PURCHASE, warehouseDestinationId: warehouseA.id,
        items: [{ productId: lotProduct.id, variantId: lotVariant.id, lotId: metadataLot.id, quantity: 8 }],
      }), companyA.id, userB.id);
      const enteredLot = await LotsService.getById(metadataLot.id, companyA.id);
      assert.equal(enteredLot.initialQuantity, 8);
      assert.equal(enteredLot.currentQuantity, 8);
      const otherLotWithSamePosition = await LotsService.create(createLotSchema.parse({
        ...lotInput, lotNumber: `${lotInput.lotNumber}-reserved`,
      }), companyA.id);
      const beforeRenameConflict = await lotMovementCounts();
      await assert.rejects(LotsService.update(metadataLot.id, updateLotSchema.parse({
        lotNumber: otherLotWithSamePosition.lotNumber,
        manufactureDate: "2024-01-01T00:00:00Z",
        expirationDate: "2024-12-31T00:00:00Z",
      }), companyA.id), /Ya existe un lote con ese número para esta variante y almacén/);
      assert.deepEqual(await LotsService.getById(metadataLot.id, companyA.id), enteredLot);
      assert.deepEqual(await lotMovementCounts(), beforeRenameConflict);
      await LotsService.delete(otherLotWithSamePosition.id, companyA.id);
      const lottedLocation = { productId: lotProduct.id, variantId: lotVariant.id, warehouseId: warehouseA.id };
      assert.equal((await StocksService.getBalance(lottedLocation, companyA.id)).transferableQuantity, 8);
      await LotsService.update(metadataLot.id, updateLotSchema.parse({
        lotNumber: metadataLot.lotNumber, manufactureDate: null, expirationDate: "2000-01-01T05:00:00Z",
      }), companyA.id);
      assert.deepEqual(await StocksService.getBalance(lottedLocation, companyA.id), {
        quantity: 8, reservedQuantity: 0, hasLots: true, transferableQuantity: 0,
      });
      await LotsService.update(metadataLot.id, updateLotSchema.parse({
        lotNumber: metadataLot.lotNumber, manufactureDate: null, expirationDate: null,
      }), companyA.id);
      const [lotStock] = await db.select().from(schema.stock).where((await import("drizzle-orm")).and(
        (await import("drizzle-orm")).eq(schema.stock.productId, lotProduct.id),
        (await import("drizzle-orm")).eq(schema.stock.warehouseId, warehouseA.id),
      ));
      assert.equal(lotStock?.quantity, 8);

      await db.update(schema.stock).set({ quantity: 10 }).where((await import("drizzle-orm")).eq(schema.stock.id, lotStock!.id));
      const beforeOversizedExit = await lotMovementCounts();
      await assert.rejects(MovementsService.create(createMovementSchema.parse({
        type: MovementType.EXIT, reason: MovementReason.SALE, warehouseOriginId: warehouseA.id,
        items: [{ productId: lotProduct.id, variantId: lotVariant.id, lotId: metadataLot.id, quantity: 9 }],
      }), companyA.id, userB.id), /Stock insuficiente en lote/);
      assert.deepEqual(await lotMovementCounts(), beforeOversizedExit);
      assert.equal((await LotsService.getById(metadataLot.id, companyA.id)).currentQuantity, 8);
      await db.update(schema.stock).set({ quantity: 8 }).where((await import("drizzle-orm")).eq(schema.stock.id, lotStock!.id));

      const transfer = (quantity: number) => createMovementSchema.parse({
        type: MovementType.TRANSFER, reason: MovementReason.ADJUSTMENT,
        referenceNumber: `TR-LOT-${marker}-${quantity}`,
        warehouseOriginId: warehouseA.id, warehouseDestinationId: warehouseA2.id,
        items: [{ productId: lotProduct.id, variantId: lotVariant.id, lotId: metadataLot.id, quantity }],
      });
      const lotRowsBeforeInvalidTransfer = await db.select().from(schema.lots).where((await import("drizzle-orm")).eq(schema.lots.productId, lotProduct.id));
      const beforeInvalidTransfer = await lotMovementCounts();
      await assert.rejects(MovementsService.create(transfer(9), companyA.id, userB.id), /Stock insuficiente/);
      assert.deepEqual(await lotMovementCounts(), beforeInvalidTransfer);
      assert.equal((await db.select().from(schema.lots).where((await import("drizzle-orm")).eq(schema.lots.productId, lotProduct.id))).length, lotRowsBeforeInvalidTransfer.length);
      const firstLotTransfer = await MovementsService.create(transfer(3), companyA.id, userB.id);
      const [destinationLot] = await db.select().from(schema.lots).where((await import("drizzle-orm")).and(
        (await import("drizzle-orm")).eq(schema.lots.companyId, companyA.id),
        (await import("drizzle-orm")).eq(schema.lots.productId, lotProduct.id),
        (await import("drizzle-orm")).eq(schema.lots.warehouseId, warehouseA2.id),
        (await import("drizzle-orm")).eq(schema.lots.lotNumber, metadataLot.lotNumber),
      ));
      assert.ok(destinationLot);
      assert.equal(destinationLot.currentQuantity, 3);
      assert.equal(destinationLot.initialQuantity, 3);
      const lastLotTransfer = await MovementsService.create(transfer(5), companyA.id, userB.id);
      assert.equal((await LotsService.getById(metadataLot.id, companyA.id)).currentQuantity, 0);
      assert.equal((await LotsService.getById(metadataLot.id, companyA.id)).initialQuantity, 8);
      const finalDestinationLot = await LotsService.getById(destinationLot.id, companyA.id);
      assert.equal(finalDestinationLot.currentQuantity, 8);
      assert.equal(finalDestinationLot.initialQuantity, 3);
      await assert.rejects(LotsService.delete(destinationLot.id, companyA.id), /saldo o historial/);
      const lotHistory = await db.select().from(schema.kardex).where((await import("drizzle-orm")).and(
        (await import("drizzle-orm")).eq(schema.kardex.productId, lotProduct.id),
        (await import("drizzle-orm")).eq(schema.kardex.movementId, lastLotTransfer.id),
      ));
      assert.ok(lotHistory.some((row) => row.warehouseId === warehouseA.id && row.lotId === metadataLot.id));
      assert.ok(lotHistory.some((row) => row.warehouseId === warehouseA2.id && row.lotId === destinationLot.id));
      const productHistory = await KardexService.getProductHistory(lotProduct.id, companyA.id);
      for (const filterFlag of [undefined, "advancedFilters", "commandFilters"]) {
        const productScope = kardexSearchParamsCache.parse({ kardexProductId: lotProduct.id, perPage: "2", filterFlag });
        const first = await KardexService.getAll(productScope, companyA.id);
        assert.equal(first.pageCount, Math.ceil(productHistory.length / 2));
        const allPages = [first.data];
        for (let page = 2; page <= first.pageCount; page++) {
          allPages.push((await KardexService.getAll({ ...productScope, page }, companyA.id)).data);
        }
        assert.deepEqual(allPages.flat().map(({ id }) => id), productHistory.map(({ id }) => id));

        const query = kardexSearchParamsCache.parse({
          lotId: metadataLot.id, filterFlag, perPage: "2",
        });
        const firstPage = await KardexService.getAll(query, companyA.id);
        assert.equal(firstPage.pageCount, 2);
        const secondPage = await KardexService.getAll({ ...query, page: 2 }, companyA.id);
        const data = [...firstPage.data, ...secondPage.data];
        assert.equal(data.length, 3);
        assert.equal(new Set(data.map(({ id }) => id)).size, 3);
        assert.ok(data.every((row) => row.lotId === metadataLot.id && row.warehouseId === warehouseA.id));

        const transferQuery = kardexSearchParamsCache.parse({ movementId: lastLotTransfer.id, filterFlag });
        const transferEntries = await KardexService.getAll(transferQuery, companyA.id);
        assert.equal(transferEntries.data.length, 2);
        assert.deepEqual(new Set(transferEntries.data.map(({ warehouseId }) => warehouseId)), new Set([warehouseA.id, warehouseA2.id]));
        assert.ok(transferEntries.data.every((row) => row.movementDetailId === lastLotTransfer.id));
        const transferOrigin = await KardexService.getAll({ ...transferQuery, lotId: [metadataLot.id] }, companyA.id);
        assert.deepEqual(transferOrigin.data.map(({ lotId }) => lotId), [metadataLot.id]);
      }

      const referenceSearch = kardexSearchParamsCache.parse({
        movementReferenceNumber: ` tr-lot-${marker.toLowerCase()}-5 `,
      });
      const matchingReference = await KardexService.getAll(referenceSearch, companyA.id);
      assert.deepEqual(matchingReference.data.map(({ movementDetailId }) => movementDetailId), [lastLotTransfer.id, lastLotTransfer.id]);
      const referenceSort = kardexSearchParamsCache.parse({
        movementId: `${firstLotTransfer.id},${lastLotTransfer.id}`, perPage: "1",
        sort: JSON.stringify([{ id: "movementReferenceNumber", desc: true }]),
      });
      assert.equal((await KardexService.getAll(referenceSort, companyA.id)).data[0]?.movementDetailId, lastLotTransfer.id);

      const [otherVariant] = await db.insert(schema.productVariants).values({
        name: lotVariant.name, sku: `alt-${marker}%`, companyId: companyA.id, productId: lotProduct.id,
      }).returning();
      assert.ok(otherVariant);
      const otherVariantLot = await LotsService.create(createLotSchema.parse({
        ...lotInput, variantId: otherVariant.id,
      }), companyA.id);
      const variantSort = lotsSearchParamsCache.parse({
        lotNumber: metadataLot.lotNumber, warehouseId: warehouseA.id, perPage: "1",
        sort: JSON.stringify([{ id: "variantLabel", desc: false }]),
      });
      const firstLot = await LotsService.getAll(variantSort, companyA.id);
      assert.equal(firstLot.pageCount, 2);
      assert.deepEqual(firstLot.data.map(({ variantLabel }) => variantLabel), [`${otherVariant.name} (${otherVariant.sku})`]);
      const secondLot = await LotsService.getAll({ ...variantSort, page: 2 }, companyA.id);
      assert.deepEqual(secondLot.data.map(({ variantLabel }) => variantLabel), [`${lotVariant.name} (${lotVariant.sku})`]);
      const trackedStockDetail = await StocksService.getById(lotStock!.id, companyA.id);
      assert.equal(trackedStockDetail.hasLots, true);
      assert.equal(trackedStockDetail.variantSku, lotVariant.sku);
      for (const filterFlag of [undefined, "advancedFilters", "commandFilters"]) {
        const positionScope: GetLotsSchema = lotsSearchParamsCache.parse({
          stockId: lotStock!.id, lotNumber: metadataLot.lotNumber, perPage: "1", filterFlag,
        });
        const positionLots = await LotsService.getAll(positionScope, companyA.id);
        assert.equal(positionLots.pageCount, 1);
        assert.deepEqual(positionLots.data.map(({ id, currentQuantity }) => ({ id, currentQuantity })), [
          { id: metadataLot.id, currentQuantity: 0 },
        ]);
        assert.deepEqual(await LotsService.getAll({ ...positionScope, page: 2 }, companyA.id), {
          data: [], pageCount: 1,
        });
        const conflictingLot = { ...positionScope, lotId: otherVariantLot.id };
        assert.deepEqual(await LotsService.getAll(conflictingLot, companyA.id), { data: [], pageCount: 0 });
      }
      const emptyHistory = kardexSearchParamsCache.parse({ lotId: otherVariantLot.id });
      assert.deepEqual(await KardexService.getAll(emptyHistory, companyA.id), { data: [], pageCount: 0 });
      const otherVariantEntry = await MovementsService.create(createMovementSchema.parse({
        type: MovementType.ENTRY,
        reason: MovementReason.PURCHASE,
        warehouseDestinationId: warehouseA.id,
        items: [{ productId: lotProduct.id, variantId: otherVariant.id, lotId: otherVariantLot.id, quantity: 1 }],
      }), companyA.id, userA.id);
      const skuScope = { kardexProductId: lotProduct.id, perPage: "1" };
      const positionHistory = (await KardexService.getProductHistory(lotProduct.id, companyA.id))
        .filter(({ variantId, warehouseId }) => variantId === lotVariant.id && warehouseId === warehouseA.id);
      assert.ok(positionHistory.length > 1);
      for (const filterFlag of [undefined, "advancedFilters", "commandFilters"]) {
        const query: Parameters<typeof KardexService.getAll>[0] = kardexSearchParamsCache.parse({
          stockId: lotStock!.id, filterFlag, perPage: "1",
        });
        const first = await KardexService.getAll(query, companyA.id);
        assert.equal(first.pageCount, positionHistory.length);
        assert.deepEqual(first.data.map(({ id }) => id), [positionHistory[0]!.id]);
        const second = await KardexService.getAll({ ...query, page: 2 }, companyA.id);
        assert.deepEqual(second.data.map(({ id }) => id), [positionHistory[1]!.id]);
        assert.deepEqual(await KardexService.getAll(query, companyB.id), { data: [], pageCount: 0 });
      }
      for (const stockId of ["invalid", randomUUID()]) {
        const query = kardexSearchParamsCache.parse({ stockId, filterFlag: "advancedFilters" });
        assert.deepEqual(await KardexService.getAll(query, companyA.id), { data: [], pageCount: 0 });
      }
      const stockSkuScope = { stockProductId: lotProduct.id, perPage: "1" };
      const skuFilter = { id: "variantSku", value: "%", variant: "text", operator: "iLike", filterId: "sku" };
      for (const params of [
        { variantSku: " % " },
        { variantSku: otherVariant.sku.toUpperCase() },
        { filterFlag: "advancedFilters", filters: JSON.stringify([skuFilter]) },
        { filterFlag: "commandFilters", filters: JSON.stringify([skuFilter]) },
      ]) {
        const result = await KardexService.getAll(kardexSearchParamsCache.parse({ ...skuScope, ...params }), companyA.id);
        assert.equal(result.pageCount, 1);
        assert.deepEqual(result.data.map(({ movementId, variantSku }) => ({ movementId, variantSku })), [
          { movementId: otherVariantEntry.id, variantSku: otherVariant.sku },
        ]);
        const stockMatches = await StocksService.getAll(stockSearchParamsCache.parse({
          ...stockSkuScope, ...params,
        }), companyA.id);
        assert.equal(stockMatches.pageCount, 1);
        assert.deepEqual(stockMatches.data.map(({ variantSku, warehouseId }) => ({ variantSku, warehouseId })), [
          { variantSku: otherVariant.sku, warehouseId: warehouseA.id },
        ]);
      }
      const sameName = await StocksService.getAll(stockSearchParamsCache.parse({
        stockProductId: lotProduct.id, warehouseId: warehouseA.id,
      }), companyA.id);
      assert.deepEqual(new Set(sameName.data.map(({ variantName }) => variantName)), new Set([lotVariant.name]));
      assert.deepEqual(new Set(sameName.data.map(({ variantSku }) => variantSku)), new Set([lotVariant.sku, otherVariant.sku]));
      const excludedPosition = stockSearchParamsCache.parse({
        stockId: lotStock!.id, variantSku: otherVariant.sku,
      });
      assert.deepEqual(await StocksService.getAll(excludedPosition, companyA.id), { data: [], pageCount: 0 });
      const excludeSku = kardexSearchParamsCache.parse({
        ...skuScope,
        perPage: "100",
        filterFlag: "advancedFilters",
        filters: JSON.stringify([{ ...skuFilter, operator: "notILike" }]),
      });
      const otherSkus = await KardexService.getAll(excludeSku, companyA.id);
      assert.deepEqual(new Set(otherSkus.data.map(({ variantSku }) => variantSku)), new Set([lotVariant.sku]));
      const skuSort = kardexSearchParamsCache.parse({
        ...skuScope, sort: JSON.stringify([{ id: "variantSku", desc: false }]),
      });
      assert.equal((await KardexService.getAll(skuSort, companyA.id)).data[0]?.variantSku, otherVariant.sku);

      await assert.rejects(LotsService.delete(metadataLot.id, companyA.id), /saldo o historial/);
      const spareLot = await LotsService.create(createLotSchema.parse({
        productId: lotProduct.id, variantId: lotVariant.id, warehouseId: warehouseA.id,
        lotNumber: `libre-${marker}`, manufactureDate: null, expirationDate: null,
      }), companyA.id);
      await assert.rejects(LotsService.deleteMany([spareLot.id, metadataLot.id], companyA.id), /saldo o historial/);
      await assert.rejects(LotsService.deleteMany([spareLot.id, lotB.id], companyA.id), /no están disponibles/);
      assert.deepEqual((await LotsService.deleteMany([spareLot.id], companyA.id)).map(({ id }) => id), [spareLot.id]);
      const beforeLotMetadataUpdate = await LotsService.getById(destinationLot.id, companyA.id);
      await LotsService.update(destinationLot.id, updateLotSchema.parse({
        lotNumber: `${metadataLot.lotNumber}-renamed`, manufactureDate: null, expirationDate: null,
      }), companyA.id);
      assert.equal((await LotsService.getById(destinationLot.id, companyA.id)).currentQuantity, beforeLotMetadataUpdate.currentQuantity);
      const lotNumberSort = kardexSearchParamsCache.parse({
        lotId: `${metadataLot.id},${destinationLot.id}`, perPage: "1",
        sort: JSON.stringify([{ id: "lotNumber", desc: true }]),
      });
      assert.equal((await KardexService.getAll(lotNumberSort, companyA.id)).data[0]?.lotId, destinationLot.id);

      // Simulate legacy/corrupt cross-tenant references to ensure joined readers do not reveal names.
      const [crossItem] = await db.insert(schema.movementItems).values({
        companyId: companyA.id, movementId: movementA.id, productId: productB.id, variantId: variantB.id, lotId: lotB.id, quantity: 1,
      }).returning();
      assert.ok(crossItem);
      const [crossStock] = await db.insert(schema.stock).values({
        companyId: companyA.id, productId: productB.id, variantId: variantB.id, warehouseId: warehouseB.id, quantity: 1,
      }).returning();
      const [stockB] = await db.insert(schema.stock).values({
        companyId: companyB.id, productId: productB.id, variantId: variantB.id, warehouseId: warehouseB.id, quantity: 2,
      }).returning();
      await db.insert(schema.productSuppliers).values({ companyId: companyA.id, productId: productA.id, supplierId: supplierB.id });
      const [crossKardex] = await db.insert(schema.kardex).values({
        companyId: companyA.id, movementId: movementB.id, movementItemId: crossItem.id, productId: productB.id,
        variantId: variantB.id, warehouseId: warehouseB.id, lotId: lotB.id, type: MovementType.ENTRY,
        reason: MovementReason.PURCHASE, balanceQuantity: 1,
      }).returning();
      const [movementItemB] = await db.insert(schema.movementItems).values({
        companyId: companyB.id, movementId: movementB.id, productId: productB.id, variantId: variantB.id, lotId: lotB.id, quantity: 2,
      }).returning();
      assert.ok(movementItemB);
      const [kardexB] = await db.insert(schema.kardex).values({
        companyId: companyB.id, movementId: movementB.id, movementItemId: movementItemB.id, productId: productB.id,
        variantId: variantB.id, warehouseId: warehouseB.id, lotId: lotB.id, type: MovementType.ENTRY,
        reason: MovementReason.PURCHASE, balanceQuantity: 2,
      }).returning();
      assert.ok(crossStock && stockB && crossKardex && kardexB);

      const movementItemsQuery = await movementItemsSearchParamsCache.parse({});
      const relatedItems = await MovementItemsService.getByMovement(movementA.id, movementItemsQuery, companyA.id);
      assert.equal(relatedItems.data[0]?.productName, null);
      assert.equal(relatedItems.data[0]?.variantName, null);
      assert.equal(relatedItems.data[0]?.variantSku, null);
      assert.equal(relatedItems.data[0]?.lotNumber, null);
      const movementDetail = await MovementsService.getById(movementA.id, companyA.id);
      assert.equal(movementDetail.warehouseOriginName, null);
      assert.equal(movementDetail.userName, null);
      assert.equal(movementDetail.items[0]?.productName, null);
      assert.equal(movementDetail.items[0]?.variantName, null);
      assert.equal(movementDetail.items[0]?.variantSku, null);
      assert.equal(movementDetail.items[0]?.lotNumber, null);
      assert.deepEqual(await MovementItemsService.getFilterOptions(movementA.id, companyA.id), {
        products: [], lots: [],
      });

      const [filterMovement] = await db.insert(schema.movements).values({
        companyId: companyA.id, type: MovementType.ENTRY, reason: MovementReason.PURCHASE,
      }).returning();
      assert.ok(filterMovement);
      await db.insert(schema.movementItems).values([
        { companyId: companyA.id, movementId: filterMovement.id, productId: lotProduct.id, variantId: lotVariant.id, lotId: metadataLot.id, quantity: 1 },
        { companyId: companyA.id, movementId: filterMovement.id, productId: lotProduct.id, variantId: otherVariant.id, lotId: otherVariantLot.id, quantity: 1 },
        { companyId: companyA.id, movementId: filterMovement.id, productId: productA.id, variantId: variantA.id, quantity: 1 },
        { companyId: companyB.id, movementId: filterMovement.id, productId: productB.id, variantId: variantB.id, lotId: lotB.id, quantity: 1 },
      ]);
      const options = await MovementItemsService.getFilterOptions(filterMovement.id, companyA.id);
      assert.deepEqual(options.products.map((option) => option.value).sort(), [productA.id, lotProduct.id].sort());
      assert.deepEqual(options.lots.map((option) => option.value).sort(), [metadataLot.id, otherVariantLot.id].sort());
      assert.equal(new Set(options.lots.map((option) => option.label)).size, 2);
      assert.ok(options.lots.every((option) => option.label.includes(metadataLot.lotNumber)));
      const sortedItems = await MovementItemsService.getByMovement(filterMovement.id, {
        ...movementItemsQuery, perPage: 1, sort: [{ id: "productId", desc: false }],
      }, companyA.id);
      assert.equal(sortedItems.pageCount, 3);
      assert.equal(sortedItems.data[0]?.productName, lotProduct.name);
      const filteredItems = await MovementItemsService.getByMovement(filterMovement.id, {
        ...movementItemsQuery, lotId: [otherVariantLot.id],
      }, companyA.id);
      assert.deepEqual(filteredItems.data.map((item) => item.lotId), [otherVariantLot.id]);
      assert.equal(filteredItems.data[0]?.variantSku, otherVariant.sku);
      const sameNameItems = (await MovementsService.getById(filterMovement.id, companyA.id)).items
        .filter((item) => item.variantName === lotVariant.name);
      assert.deepEqual(sameNameItems.map((item) => item.variantSku).sort(), [lotVariant.sku, otherVariant.sku].sort());
      assert.deepEqual(await MovementItemsService.getFilterOptions(filterMovement.id, companyB.id), {
        products: [], lots: [],
      });
      assert.deepEqual(await MovementItemsService.getByMovement(filterMovement.id, movementItemsQuery, companyB.id), {
        data: [], pageCount: 0,
      });
      const movementsQuery = await movementsSearchParamsCache.parse({ perPage: "100" });
      const movementList = await MovementsService.getAll(movementsQuery, companyA.id);
      const visibleMovement = movementList.data.find((movement) => movement.id === movementA.id);
      assert.ok(visibleMovement);
      assert.equal(visibleMovement.warehouseOriginName, null);
      assert.equal(visibleMovement.responsibleUserEmail, null);
      const stockDetail = await StocksService.getById(crossStock.id, companyA.id);
      assert.equal("kardexSequence" in stockDetail, false);
      assert.equal(stockDetail.productName, null);
      assert.equal(stockDetail.hasLots, null);
      assert.equal(stockDetail.variantName, null);
      assert.equal(stockDetail.variantSku, null);
      assert.equal(stockDetail.warehouseName, null);
      await assert.rejects(StocksService.getById(stockB.id, companyA.id), /Stock no encontrado/);
      const productSuppliersQuery = await productSuppliersSearchParamsCache.parse({});
      const relatedSuppliers = await ProductSuppliersService.getByProduct(productA.id, productSuppliersQuery, companyA.id);
      assert.equal(relatedSuppliers.data[0]?.supplierName, null);
      const kardexDetail = await KardexService.getById(crossKardex.id, companyA.id);
      assert.equal(kardexDetail.productName, null);
      assert.equal(kardexDetail.variantName, null);
      assert.equal(kardexDetail.warehouseName, null);
      assert.equal(kardexDetail.lotNumber, null);
      assert.equal(kardexDetail.movementReferenceNumber, null);
      await assert.rejects(KardexService.getById(kardexB.id, companyA.id), /Registro kardex no encontrado/);

      await assert.rejects(ProductsService.getById(productB.id, companyA.id), /Producto no encontrado/);
      await assert.rejects(MovementsService.getById(movementB.id, companyA.id), /Movimiento no encontrado/);
      await db.update(schema.categories).set({ parentId: categoryB.id }).where((await import("drizzle-orm")).eq(schema.categories.id, categoryA.id));
      const categoriesQuery = await categoriesSearchParamsCache.parse({});
      const tenantCategories = await CategoriesService.getAll(categoriesQuery, companyA.id);
      assert.equal(tenantCategories.data.some((category) => category.id === categoryB.id), false);
      assert.equal(tenantCategories.data.find((category) => category.id === categoryA.id)?.parentName, null);
      await assert.rejects(LotsService.getById(lotB.id, companyA.id), /Lote no encontrado/);
      await db.update(schema.products).set({ categoryId: categoryB.id }).where((await import("drizzle-orm")).eq(schema.products.id, productA.id));
      assert.equal((await ProductsService.getById(productA.id, companyA.id)).categoryName, null);
      assert.equal((await ProductOptionsService.getAllByProduct(productB.id, companyA.id)).length, 0);
      assert.equal((await ProductVariantsService.getOptionsByProduct(productB.id, companyA.id)).length, 0);
      const productsQuery = await productsSearchParamsCache.parse({});
      assert.equal((await ProductsService.getAll(productsQuery, companyA.id)).data.some((product) => product.id === productB.id), false);
      const lotsQuery = await lotsSearchParamsCache.parse({});
      assert.equal((await LotsService.getAll(lotsQuery, companyA.id)).data.some((lot) => lot.id === lotB.id), false);
      const stockQuery = await stockSearchParamsCache.parse({});
      assert.equal((await StocksService.getAll(stockQuery, companyA.id)).data.some((row) => row.id === stockB.id), false);
      const scopedStock = await StocksService.getAll({ ...stockQuery, stockId: adjusted.id }, companyA.id);
      assert.deepEqual(scopedStock.data.map(({ id }) => id), [adjusted.id]);
      for (const stockId of [stockB.id, "not-a-stock-id"]) {
        assert.deepEqual(await StocksService.getAll({ ...stockQuery, stockId }, companyA.id), { data: [], pageCount: 0 });
      }
      for (const stockId of [stockB.id, "not-a-stock-id", randomUUID()]) {
        const positionScope = lotsSearchParamsCache.parse({ stockId, filterFlag: "advancedFilters" });
        assert.deepEqual(await LotsService.getAll(positionScope, companyA.id), { data: [], pageCount: 0 });
      }
      const [legacyStock] = (await StocksService.getAll(
        stockSearchParamsCache.parse({ productId: productB.id, warehouseId: warehouseB.id }), companyA.id
      )).data;
      assert.equal(legacyStock?.id, crossStock.id);
      assert.equal(legacyStock?.available, 0);
      assert.equal(legacyStock?.variantSku, null);
      const foreignStockSku = stockSearchParamsCache.parse({ variantSku: variantB.sku });
      assert.deepEqual(await StocksService.getAll(foreignStockSku, companyA.id), { data: [], pageCount: 0 });
      assert.deepEqual(await StocksService.getProductBalance(productB.id, companyA.id), {
        quantity: 0, reservedQuantity: 0, transferableQuantity: 0,
      });
      const kardexQuery = await kardexSearchParamsCache.parse({});
      const tenantHistory = await KardexService.getAll({ ...kardexQuery, perPage: 100 }, companyA.id);
      assert.equal(tenantHistory.data.some((entry) => entry.id === kardexB.id), false);
      assert.equal(tenantHistory.data.find(({ id }) => id === crossKardex.id)?.variantSku, null);
      const foreignSku = kardexSearchParamsCache.parse({ variantSku: variantB.sku });
      assert.deepEqual(await KardexService.getAll(foreignSku, companyA.id), { data: [], pageCount: 0 });
      for (const kardexProductId of [productB.id, "not-a-product-id", randomUUID()]) {
        const scopedHistory = kardexSearchParamsCache.parse({ kardexProductId, filterFlag: "advancedFilters" });
        assert.deepEqual(await KardexService.getAll(scopedHistory, companyA.id), { data: [], pageCount: 0 });
      }
      for (const lotId of [lotB.id, "not-a-lot-id"]) {
        const scopedHistory = kardexSearchParamsCache.parse({ lotId, filterFlag: "advancedFilters" });
        assert.deepEqual(await KardexService.getAll(scopedHistory, companyA.id), { data: [], pageCount: 0 });
      }
      for (const movementId of [movementB.id, "not-a-movement-id"]) {
        const scopedHistory = kardexSearchParamsCache.parse({ movementId, filterFlag: "advancedFilters" });
        assert.deepEqual(await KardexService.getAll(scopedHistory, companyA.id), { data: [], pageCount: 0 });
      }

      const advancedNameFilter = (id: string, value: string) => ({
        perPage: "1", filterFlag: "advancedFilters",
        filters: JSON.stringify([{ id, value, variant: "text", operator: "iLike", filterId: "related" }]),
      });
      const otherName = productB.name;
      const itemAdvanced = await movementItemsSearchParamsCache.parse(advancedNameFilter("productName", otherName));
      assert.equal((await MovementItemsService.getByMovement(movementA.id, itemAdvanced, companyA.id)).data.length, 0);
      const supplierFilter = advancedNameFilter("supplierName", supplierB.name);
      const supplierAdvanced = await productSuppliersSearchParamsCache.parse({
        [productSuppliersQueryKeys.perPage]: supplierFilter.perPage,
        [productSuppliersQueryKeys.filterFlag]: supplierFilter.filterFlag,
        [productSuppliersQueryKeys.filters]: supplierFilter.filters,
      });
      assert.equal((await ProductSuppliersService.getByProduct(productA.id, supplierAdvanced, companyA.id)).data.length, 0);
      const matchesByName = async (name: string) => {
        const query = await productSuppliersSearchParamsCache.parse({
          [productSuppliersQueryKeys.supplierName]: name.toLowerCase(),
        });
        return (await ProductSuppliersService.getByProduct(productA.id, query, companyA.id)).data;
      };
      assert.deepEqual((await matchesByName(supplierA.name)).map(({ id }) => id), [association.id]);
      assert.deepEqual(await matchesByName(supplierB.name), []);
      const stockAdvanced = await stockSearchParamsCache.parse(advancedNameFilter("productName", otherName));
      assert.equal((await StocksService.getAll(stockAdvanced, companyA.id)).data.length, 0);
      const kardexAdvanced = await kardexSearchParamsCache.parse(advancedNameFilter("productName", otherName));
      assert.equal((await KardexService.getAll(kardexAdvanced, companyA.id)).data.length, 0);
      const movementsAdvanced = await movementsSearchParamsCache.parse(advancedNameFilter("warehouseOriginName", warehouseB.name));
      assert.equal((await MovementsService.getAll(movementsAdvanced, companyA.id)).data.length, 0);

      const [wideProduct] = await db.insert(schema.products).values({
        name: `Wide costs ${marker}`, sku: `wide-cost-${marker}`, companyId: companyA.id,
      }).returning();
      assert.ok(wideProduct);
      const [wideVariant] = await db.insert(schema.productVariants).values({
        name: `Wide costs variant ${marker}`, sku: `wide-cost-variant-${marker}`,
        companyId: companyA.id, productId: wideProduct.id,
      }).returning();
      assert.ok(wideVariant);
      const item = { productId: wideProduct.id, variantId: wideVariant.id };
      const unitCost = BigInt(2_147_483_647);
      const entryQuantity = 2_000_000_001;
      const totalCost = BigInt(entryQuantity) * unitCost;
      const wideEntry = await MovementsService.create(createMovementSchema.parse({
        type: MovementType.ENTRY,
        reason: MovementReason.PURCHASE,
        warehouseDestinationId: warehouseA.id,
        items: [{ ...item, quantity: entryQuantity, unitCostCents: 21_474_836.47 }],
      }), companyA.id, userA.id);
      const [wideRow] = await KardexService.getMovementHistory(wideEntry.id, companyA.id);
      assert.ok(wideRow);
      const bigCostRows = [
        wideRow,
        await KardexService.getById(wideRow.id, companyA.id),
        (await KardexService.getProductHistory(wideProduct.id, companyA.id))[0],
        (await KardexService.getWarehouseHistory(warehouseA.id, companyA.id)).find((row) => row.id === wideRow.id),
        (await KardexService.getAll({ ...kardexQuery, productId: [wideProduct.id] }, companyA.id)).data[0],
      ];
      for (const row of bigCostRows) {
        assert.equal(row?.totalCostCents, totalCost.toString());
        assert.equal(row.balanceValueCents, totalCost.toString());
      }
      assert.equal(JSON.parse(JSON.stringify(wideRow)).totalCostCents, totalCost.toString());
      const { buildCSV } = await import("../src/lib/export");
      assert.equal(buildCSV(["totalCostCents"], [[wideRow.totalCostCents]]), `"totalCostCents"\n"${totalCost}"`);

      const transferQuantity = 1_000_000_001;
      const transferCost = BigInt(transferQuantity) * unitCost;
      const wideTransfer = await MovementsService.create(createMovementSchema.parse({
        type: MovementType.TRANSFER,
        reason: MovementReason.MANUAL,
        warehouseOriginId: warehouseA.id,
        warehouseDestinationId: warehouseA2.id,
        items: [{ ...item, quantity: transferQuantity }],
      }), companyA.id, userA.id);
      const wideTransferRows = await KardexService.getMovementHistory(wideTransfer.id, companyA.id);
      assert.equal(wideTransferRows.length, 2);
      for (const row of wideTransferRows) {
        assert.equal(row.totalCostCents, transferCost.toString());
        assert.equal(row.unitCostCents, Number(unitCost));
      }
      assert.equal(wideTransferRows.reduce((value, row) => value + BigInt(row.balanceValueCents), BigInt(0)), totalCost);
      const wideTransferItems = await MovementItemsService.getByMovement(wideTransfer.id, movementItemsQuery, companyA.id, true);
      assert.deepEqual(wideTransferItems.data.map((row) =>
        [row.unitCostCents, row.appliedUnitCostCents, row.appliedTotalCostCents]),
      [[null, Number(unitCost), transferCost.toString()]]);

      const wideExit = await MovementsService.create(createMovementSchema.parse({
        type: MovementType.EXIT,
        reason: MovementReason.SALE,
        warehouseOriginId: warehouseA2.id,
        items: [{ ...item, quantity: 1 }],
      }), companyA.id, userA.id);
      const [wideExitRow] = await KardexService.getMovementHistory(wideExit.id, companyA.id);
      assert.equal(wideExitRow?.totalCostCents, Number(unitCost));
      assert.equal(wideExitRow?.balanceValueCents, (transferCost - unitCost).toString());

      const mixedCostEntry = await MovementsService.create(createMovementSchema.parse({
        type: MovementType.ENTRY,
        reason: MovementReason.PURCHASE,
        warehouseDestinationId: warehouseA2.id,
        items: [9, 10, 0, undefined].map(unitCostCents => ({ ...item, quantity: 1, unitCostCents })),
      }), companyA.id, userA.id);
      const byAppliedTotal = movementItemsSearchParamsCache.parse({
        sort: JSON.stringify([{ id: "appliedTotalCostCents", desc: true }]),
      });
      const { data: sortedCosts } = await MovementItemsService.getByMovement(mixedCostEntry.id, byAppliedTotal, companyA.id, true);
      assert.deepEqual(sortedCosts.map((row) => row.appliedTotalCostCents), [1000, 900, 0, 0]);
      assert.deepEqual(new Set(sortedCosts.slice(2).map((row) => row.unitCostCents)), new Set([0, null]));
    } finally {
      await integrationDb?.$client.end();
      await client.end();
    }
  }
);
