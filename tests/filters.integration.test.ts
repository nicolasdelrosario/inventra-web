import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";

import type { PoolClient } from "pg";

import type { GetProductsSchema } from "../src/models/products/schemas";
import { prepareTestSchema } from "./helpers/postgres-schema";

const databaseUrl = process.env.TEST_DATABASE_URL;

test(
  "tag and related filters preserve tenant scope and pagination counts",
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
      JWT_SECRET: "filter-integration-test-secret",
      COOKIE_SECURE: "false",
      NEXT_PUBLIC_API_URL: "http://localhost:3000",
    });
    const { Client } = await import("pg");
    const client = new Client({ connectionString: databaseUrl });
    await client.connect();
    let integrationDb: { $client: { end: () => Promise<void> } } | undefined;
    try {
      await prepareTestSchema(client, databaseUrl!, ["taggings"]);
      const [
        { db },
        schema,
        { ProductsService },
        { CategoriesService },
        { productsSearchParamsCache },
        { categoriesSearchParamsCache },
        { StocksService },
        { stockSearchParamsCache },
        { MovementReason, MovementType, TagEntityType, UserRole },
        { ProductVariantsService },
        { productVariantsSearchParamsCache, productVariantsQueryKeys },
        { MovementsService },
        { movementsSearchParamsCache },
        { WarehousesService },
        { warehousesSearchParamsCache },
      ] = await Promise.all([
        import("../src/server/db"),
        import("../src/server/db/schema"),
        import("../src/models/products/mvc/service"),
        import("../src/models/categories/mvc/service"),
        import("../src/models/products/schemas"),
        import("../src/models/categories/schemas"),
        import("../src/models/stocks/mvc/service"),
        import("../src/models/stocks/schemas"),
        import("../src/core/constants"),
        import("../src/models/product-variants/mvc/service"),
        import("../src/models/product-variants/schemas"),
        import("../src/models/movements/mvc/service"),
        import("../src/models/movements/schemas"),
        import("../src/models/warehouses/mvc/service"),
        import("../src/models/warehouses/schemas"),
      ]);
      integrationDb = db;
      const marker = randomUUID();
      const [a, b] = await db
        .insert(schema.companies)
        .values([
          { name: `a ${marker}`, country: "PE" },
          { name: `b ${marker}`, country: "PE" },
        ])
        .returning();
      assert.ok(a && b);
      const [categoryA, categoryB] = await db
        .insert(schema.categories)
        .values([
          { companyId: a.id, name: `Food ${marker}` },
          { companyId: b.id, name: `Food ${marker}` },
        ])
        .returning();
      assert.ok(categoryA && categoryB);
      const [productA, productB] = await db
        .insert(schema.products)
        .values([
          {
            companyId: a.id,
            name: `a ${marker}`,
            sku: `a-${marker}`,
            categoryId: categoryA.id,
            costPriceCents: 125,
          },
          {
            companyId: b.id,
            name: `b ${marker}`,
            sku: `b-${marker}`,
            categoryId: categoryB.id,
          },
        ])
        .returning();
      const [tagA, tagA2, tagB] = await db
        .insert(schema.tags)
        .values([
          { companyId: a.id, name: `a ${marker}`, color: "#ffffff" },
          { companyId: a.id, name: `a2 ${marker}`, color: "#ffffff" },
          { companyId: b.id, name: `b ${marker}`, color: "#ffffff" },
        ])
        .returning();
      assert.ok(productA && productB && tagA && tagA2 && tagB);
      await db.insert(schema.taggings).values([
        {
          companyId: a.id,
          entityType: TagEntityType.PRODUCT,
          entityId: productA.id,
          tagId: tagA.id,
        },
        {
          companyId: a.id,
          entityType: TagEntityType.PRODUCT,
          entityId: productA.id,
          tagId: tagA2.id,
        },
        {
          companyId: b.id,
          entityType: TagEntityType.PRODUCT,
          entityId: productB.id,
          tagId: tagB.id,
        },
      ]);
      const basic = await productsSearchParamsCache.parse({
        tagIds: `${tagA.id},${tagA2.id}`,
        perPage: "1",
      });
      const basicResult = await ProductsService.getAll(basic, a.id);
      assert.deepEqual(
        basicResult.data.map((row) => row.id),
        [productA.id]
      );
      assert.equal(basicResult.pageCount, 1);
      for (const search of [
        { tagIds: `${tagA.id},old-tag` },
        { categoryId: "old-category" },
      ]) {
        const malformed = productsSearchParamsCache.parse(search);
        assert.deepEqual(await ProductsService.getAll(malformed, a.id), { data: [], pageCount: 0 });
      }
      const foreign = await productsSearchParamsCache.parse({
        tagIds: tagB.id,
      });
      assert.equal(
        (await ProductsService.getAll(foreign, a.id)).data.length,
        0
      );
      const advanced = await productsSearchParamsCache.parse({
        filterFlag: "advancedFilters",
        perPage: "1",
        filters: JSON.stringify([
          {
            id: "categoryName",
            variant: "text",
            operator: "iLike",
            value: marker,
            filterId: "1",
          },
          {
            id: "tagsIds",
            variant: "multiSelect",
            operator: "inArray",
            value: [tagA.id, tagA2.id],
            filterId: "2",
          },
        ]),
      });
      const advancedResult = await ProductsService.getAll(advanced, a.id);
      assert.deepEqual(
        advancedResult.data.map((row) => row.id),
        [productA.id]
      );
      assert.equal(advancedResult.pageCount, 1);
      for (const [operator, value, expected] of [
        ["inArray", [tagB.id], 0],
        ["notInArray", [tagB.id], 1],
        ["notInArray", [tagA.id], 0],
        ["notInArray", [tagA.id, "old-tag"], 0],
        ["isEmpty", "", 0],
        ["isNotEmpty", "", 1],
      ] as const) {
        const tagFilter = await productsSearchParamsCache.parse({
          filterFlag: "advancedFilters",
          filters: JSON.stringify([
            {
              id: "tagIds",
              variant: "multiSelect",
              operator,
              value,
              filterId: "tag",
            },
          ]),
        });
        assert.equal(
          (await ProductsService.getAll(tagFilter, a.id)).data.length,
          expected
        );
      }
      for (const [bounds, expected] of [
        ["1.25,1.25", 1],
        [",1.24", 0],
        ["1.26,", 0],
        ["0,1.25", 1],
      ] as const) {
        const range = await productsSearchParamsCache.parse({
          costPriceCents: bounds,
        });
        assert.equal(
          (await ProductsService.getAll(range, a.id)).data.length,
          expected
        );
      }
      const invalid = await productsSearchParamsCache.parse({
        costPriceCents: "oops,",
      });
      await assert.rejects(ProductsService.getAll(invalid, a.id), /inválido/);
      for (const rule of [
        { id: "oldCatalogField", variant: "text", operator: "iLike", value: "Food" },
        { id: "costPriceCents", variant: "range", operator: "isBetween", value: ["", "pendiente"] },
      ]) {
        const savedBasic: GetProductsSchema = await productsSearchParamsCache.parse({
          sku: productA.sku,
          filters: JSON.stringify([{ ...rule, filterId: "saved" }]),
        });
        const result = await ProductsService.getAll(savedBasic, a.id);
        assert.deepEqual(result.data.map(({ id }) => id), [productA.id]);
        assert.equal(result.pageCount, 1);
        assert.deepEqual((await ProductsService.getAll(savedBasic, b.id)).data, []);
        for (const filterFlag of ["advancedFilters", "commandFilters"] as const) {
          await assert.rejects(
            ProductsService.getAll({ ...savedBasic, filterFlag }, a.id),
            /Campo de filtro no admitido|Valor numérico de filtro inválido/,
          );
        }
      }
      for (const [operator, expected] of [["isEmpty", []], ["isNotEmpty", [productB.id]]] as const) {
        const cost = productsSearchParamsCache.parse({
          filterFlag: "advancedFilters",
          filters: JSON.stringify([{
            id: "costPriceCents", variant: "range", operator, value: "", filterId: "cost",
          }]),
        });
        assert.deepEqual((await ProductsService.getAll(cost, b.id)).data.map(({ id }) => id), expected);
      }
      const [child] = await db
        .insert(schema.categories)
        .values({
          companyId: a.id,
          name: `child ${marker}`,
          parentId: categoryA.id,
        })
        .returning();
      assert.ok(child);
      const parentFilter = await categoriesSearchParamsCache.parse({
        parentName: marker,
        perPage: "1",
      });
      const categories = await CategoriesService.getAll(parentFilter, a.id);
      assert.deepEqual(
        categories.data.map((row) => row.id),
        [child.id]
      );
      assert.equal(categories.pageCount, 1);
      await db.insert(schema.taggings).values({
        companyId: a.id,
        entityType: TagEntityType.CATEGORY,
        entityId: child.id,
        tagId: tagA.id,
      });
      const taggedCategories = await categoriesSearchParamsCache.parse({
        tagIds: tagA.id,
      });
      assert.deepEqual(
        (await CategoriesService.getAll(taggedCategories, a.id)).data.map(
          (row) => row.id
        ),
        [child.id]
      );
      const advancedTags = await categoriesSearchParamsCache.parse({
        filterFlag: "advancedFilters",
        filters: JSON.stringify([
          {
            id: "tagsIds",
            variant: "multiSelect",
            operator: "inArray",
            value: [tagA.id],
            filterId: "tag",
          },
        ]),
      });
      assert.deepEqual(
        (await CategoriesService.getAll(advancedTags, a.id)).data.map(
          (row) => row.id
        ),
        [child.id]
      );
      const [variant] = await db
        .insert(schema.productVariants)
        .values({
          companyId: a.id,
          productId: productA.id,
          name: `variant ${marker}`,
          sku: `v-${marker}`,
        })
        .returning();
      const [warehouse, otherWarehouse] = await db
        .insert(schema.warehouses)
        .values([
          { companyId: a.id, name: `warehouse ${marker}` },
          { companyId: a.id, name: `other warehouse ${marker}` },
        ])
        .returning();
      assert.ok(variant && warehouse && otherWarehouse);
      const position = {
        companyId: a.id,
        productId: productA.id,
        variantId: variant.id,
      };
      const [basicPosition, advancedPosition] = await db
        .insert(schema.stock)
        .values([
          { ...position, warehouseId: warehouse.id, quantity: 0 },
          { ...position, warehouseId: otherWarehouse.id, quantity: 5 },
        ])
        .returning({ id: schema.stock.id });
      assert.ok(basicPosition && advancedPosition);
      const stockInput = await stockSearchParamsCache.parse({
        filterFlag: "advancedFilters",
        perPage: "1",
        filters: JSON.stringify([
          {
            id: "warehouseName",
            variant: "text",
            operator: "eq",
            value: otherWarehouse.name,
            filterId: "stock",
          },
        ]),
        quantity: ",0",
      });
      for (const [filterFlag, expected] of [
        [stockInput.filterFlag, advancedPosition.id],
        ["commandFilters", advancedPosition.id],
        [null, basicPosition.id],
      ] as const) {
        const input = { ...stockInput, filterFlag };
        const result = await StocksService.getAll(input, a.id);
        assert.deepEqual(result.data.map(({ id }) => id), [expected]);
        assert.equal(result.pageCount, 1);
      }
      for (const [value, expectedId] of [
        [["", "0"], basicPosition.id],
        [["0.5", ""], advancedPosition.id],
        [["", "0.5"], basicPosition.id],
        [["2147483648", ""], undefined],
        [["1", "0"], undefined],
      ] as const) {
        for (const input of [
          { quantity: value.join(",") },
          {
            filterFlag: "advancedFilters",
            filters: JSON.stringify([{
              id: "quantity", value, variant: "range", operator: "isBetween", filterId: "quantity",
            }]),
          },
        ]) {
          const search = stockSearchParamsCache.parse({ ...input, perPage: "1" });
          const result = await StocksService.getAll(search, a.id);
          assert.deepEqual(result.data.map(({ id }) => id), expectedId ? [expectedId] : []);
          assert.equal(result.pageCount, expectedId ? 1 : 0);
        }
      }
      const scopedInput = { ...stockInput, stockId: advancedPosition.id };
      const scopedResult = await StocksService.getAll(scopedInput, a.id);
      assert.deepEqual(scopedResult.data.map(({ id }) => id), [advancedPosition.id]);
      assert.equal(scopedResult.pageCount, 1);
      assert.deepEqual(await StocksService.getAll(scopedInput, b.id), { data: [], pageCount: 0 });
      assert.deepEqual(await StocksService.getAll({ ...scopedInput, filterFlag: null }, a.id), {
        data: [],
        pageCount: 0,
      });

      const [inactiveProduct] = await db.insert(schema.products).values({
        companyId: a.id,
        name: `inactive product ${marker}`,
        sku: `inactive-product-${marker}`,
        isActive: false,
      }).returning();
      const [inactiveVariant] = await db.insert(schema.productVariants).values({
        companyId: a.id,
        productId: productA.id,
        name: `inactive variant ${marker}`,
        sku: `inactive-variant-${marker}`,
        isActive: false,
      }).returning();
      assert.ok(inactiveProduct && inactiveVariant);

      for (const [status, productIds, variantIds] of [
        [undefined, [productA.id, inactiveProduct.id], [variant.id, inactiveVariant.id]],
        ["true", [productA.id], [variant.id]],
        ["false", [inactiveProduct.id], [inactiveVariant.id]],
      ] as const) {
        const productInput = productsSearchParamsCache.parse({ isActive: status });
        const variantInput = productVariantsSearchParamsCache.parse({
          [productVariantsQueryKeys.isActive]: status,
        });
        const productResults = await ProductsService.getAll(productInput, a.id);
        const variantResults = await ProductVariantsService.getByProduct(productA.id, variantInput, a.id);
        const productPage = await ProductsService.getAll({ ...productInput, perPage: 1 }, a.id);
        const variantPage = await ProductVariantsService.getByProduct(productA.id, { ...variantInput, perPage: 1 }, a.id);
        assert.deepEqual(productResults.data.map(({ id }) => id).sort(), [...productIds].sort());
        assert.deepEqual(variantResults.data.map(({ id }) => id).sort(), [...variantIds].sort());
        assert.equal(productPage.pageCount, productIds.length);
        assert.equal(variantPage.pageCount, variantIds.length);
      }
      assert.deepEqual((await ProductsService.get(a.id)).map(({ id }) => id), [productA.id]);
      assert.deepEqual((await ProductVariantsService.getOptionsByProduct(productA.id, a.id)).map(({ id }) => id), [variant.id]);

      const tiedName = `Orden compartido ${marker}`;
      const tiedProducts = await db.insert(schema.products).values(
        Array.from({ length: 25 }, (_, index) => ({
          companyId: a.id,
          name: tiedName,
          sku: `tied-${marker}-${index}`,
          createdAt: new Date("2026-01-01T12:00:00Z"),
        }))
      ).returning({ id: schema.products.id });
      const tieQuery = await productsSearchParamsCache.parse({ name: tiedName, perPage: "10" });
      const orders: (typeof tieQuery.sort)[] = [tieQuery.sort, [{ id: "name", desc: false }]];
      for (const sort of orders) {
        const pages: Awaited<ReturnType<typeof ProductsService.getAll>>[] = await Promise.all(
          [1, 2, 3].map((page) => ProductsService.getAll({ ...tieQuery, page, sort }, a.id))
        );
        assert.deepEqual(pages.map(({ pageCount }) => pageCount), [3, 3, 3]);
        assert.deepEqual(
          pages.flatMap(({ data }) => data.map(({ id }) => id)),
          tiedProducts.map(({ id }) => id).sort()
        );
      }

      const [sortCompany] = await db.insert(schema.companies).values({
        name: `related sort ${marker}`, country: "PE",
      }).returning({ id: schema.companies.id });
      assert.ok(sortCompany);
      const sortCompanyId = sortCompany.id;
      const [zuluId, alfaId] = [randomUUID(), randomUUID()].sort();
      const relations = [
        { id: alfaId!, name: "Alfa", companyId: sortCompanyId },
        { id: zuluId!, name: "Zulu", companyId: sortCompanyId },
      ];
      await db.insert(schema.categories).values(relations);
      await db.insert(schema.unitsOfMeasure).values(relations.map(relation => ({
        ...relation, symbol: relation.name,
      })));
      await db.insert(schema.users).values(relations.map(({ id, name }) => ({
        id, name: "Ana", paternalLastName: name, maternalLastName: "Prueba",
        email: `related-${name}-${marker}@example.test`, password: "fixture",
      })));
      await db.insert(schema.memberships).values(relations.map(({ id, companyId }) => ({
        userId: id, companyId, role: UserRole.ADMIN,
      })));
      await db.insert(schema.warehouses).values(relations.map(relation => ({
        ...relation, responsibleUserId: relation.id,
      })));
      const orderedProducts = await db.insert(schema.products).values(relations.map(({ id, name, companyId }) => ({
        name, sku: name, companyId, categoryId: id, unitOfMeasureId: id,
      }))).returning();
      const orderedMovements = await db.insert(schema.movements).values(relations.map(({ id, name, companyId }, index) => ({
        companyId, referenceNumber: name, type: MovementType.TRANSFER, reason: MovementReason.MANUAL,
        warehouseOriginId: id, warehouseDestinationId: relations[1 - index]!.id, responsibleUserId: id,
      }))).returning();

      type Search = Record<string, string>;
      const relatedSorts = [
        {
          list: (input: Search) => ProductsService.getAll(productsSearchParamsCache.parse(input), sortCompanyId),
          records: orderedProducts,
          sortKeys: ["categoryId", "categoryName", "unitOfMeasureId", "unitOfMeasureName"],
        },
        {
          list: (input: Search) => MovementsService.getAll(movementsSearchParamsCache.parse(input), sortCompanyId),
          records: orderedMovements,
          sortKeys: ["warehouseOriginId", "warehouseOriginName", "responsibleUserId", "responsibleUserName"],
        },
        {
          list: (input: Search) => MovementsService.getAll(movementsSearchParamsCache.parse(input), sortCompanyId),
          records: [...orderedMovements].reverse(),
          sortKeys: ["warehouseDestinationId", "warehouseDestinationName"],
        },
        {
          list: (input: Search) => WarehousesService.getAll(warehousesSearchParamsCache.parse(input), sortCompanyId),
          records: relations,
          sortKeys: ["responsibleUserId", "responsibleUserName"],
        },
      ];
      for (const { list, records, sortKeys } of relatedSorts) {
        for (const id of sortKeys) {
          for (const desc of [false, true]) {
            const expected = (desc ? [...records].reverse() : records).map(row => row.id);
            const sort = JSON.stringify([{ id, desc }]);
            const first = await list({ sort, perPage: "1", page: "1" });
            const second = await list({ sort, perPage: "1", page: "2" });
            assert.deepEqual([first.pageCount, second.pageCount], [2, 2]);
            assert.deepEqual([...first.data, ...second.data].map(row => row.id), expected, sort);
            assert.deepEqual((await list({ sort })).data.map(row => row.id), expected, sort);
          }
        }
      }
      const [withoutResponsible] = await db.insert(schema.warehouses).values({
        name: "Sin responsable",
        companyId: sortCompanyId,
      }).returning({ id: schema.warehouses.id });
      assert.ok(withoutResponsible);
      const warehouseList = (search: Search) =>
        WarehousesService.getAll(warehousesSearchParamsCache.parse(search), sortCompanyId);
      assert.deepEqual(await warehouseList({ responsibleUserId: `${alfaId},old-id` }), { data: [], pageCount: 0 });
      const upperCase = await warehouseList({ responsibleUserId: alfaId!.toUpperCase() });
      assert.deepEqual(upperCase.data.map(({ id }) => id), [alfaId]);

      const responsibleFilter = (operator: string, value: string | string[]) => ({
        id: "responsibleUserId", variant: "multiSelect", operator, value, filterId: "responsible",
      });
      for (const [operator, expected] of [
        ["isEmpty", [withoutResponsible.id]],
        ["isNotEmpty", [alfaId, zuluId]],
      ] as const) {
        const result = await warehouseList({
          filterFlag: "advancedFilters",
          filters: JSON.stringify([responsibleFilter(operator, "")]),
        });
        assert.deepEqual(new Set(result.data.map(({ id }) => id)), new Set(expected));
      }
      const mixed = await warehouseList({
        filterFlag: "advancedFilters",
        joinOperator: "or",
        filters: JSON.stringify([
          responsibleFilter("notInArray", ["old-id"]),
          { id: "name", variant: "text", operator: "eq", value: "Alfa", filterId: "name" },
        ]),
      });
      assert.deepEqual(mixed.data.map(({ id }) => id), [alfaId]);

      const [sameName] = await db.insert(schema.products).values([
        { companyId: sortCompanyId, name: "Alfa", sku: "AAA", description: "Descripción de prueba" },
        { companyId: sortCompanyId, name: "Inactivo", sku: "INACTIVO", isActive: false },
      ]).returning({ id: schema.products.id });
      const [historicalWarehouse] = await db.insert(schema.warehouses).values({
        companyId: sortCompanyId,
        name: "Histórico",
        address: "Dirección de prueba",
        isActive: false,
      }).returning({ id: schema.warehouses.id });
      assert.ok(sameName && historicalWarehouse);
      assert.deepEqual(await ProductsService.getFilterOptions(sortCompanyId), [
        { id: sameName.id, name: "Alfa", sku: "AAA" },
        ...orderedProducts.map(({ id, name, sku }) => ({ id, name, sku })),
      ]);
      assert.deepEqual(await WarehousesService.getFilterOptions(sortCompanyId), [
        { id: alfaId, name: "Alfa" },
        { id: historicalWarehouse.id, name: "Histórico" },
        { id: withoutResponsible.id, name: "Sin responsable" },
        { id: zuluId, name: "Zulu" },
      ]);

      const productPage = productsSearchParamsCache.parse({ sku: "AAA", perPage: "1" });
      let restoreQuery: (() => void) | undefined;
      let countIntercepted = false;
      // Commit the edit on another connection after the page query and before its count.
      const editBeforeCount = (connection: PoolClient) => {
        if (restoreQuery) return;
        const query = connection.query;
        restoreQuery = () => { connection.query = query; };
        connection.query = ((...args: unknown[]) => {
          const [statement] = args;
          const sql = typeof statement === "string"
            ? statement
            : statement && typeof statement === "object" && "text" in statement ? statement.text : "";
          const execute = () => Reflect.apply(query, connection, args);
          if (typeof sql !== "string" || !/^select count\(\*\) from "products"/i.test(sql)) return execute();
          countIntercepted = true;
          return client.query("update products set sku = $1 where id = $2", ["CHANGED", sameName.id]).then(execute);
        }) as typeof query;
      };
      db.$client.on("acquire", editBeforeCount);
      try {
        const page = await ProductsService.getAll(productPage, sortCompanyId);
        assert.ok(countIntercepted);
        assert.deepEqual(page.data.map(({ id, sku }) => ({ id, sku })), [{ id: sameName.id, sku: "AAA" }]);
        assert.equal(page.pageCount, 1);
      } finally {
        db.$client.off("acquire", editBeforeCount);
        restoreQuery?.();
      }
      assert.deepEqual(await ProductsService.getAll(productPage, sortCompanyId), { data: [], pageCount: 0 });
    } finally {
      await integrationDb?.$client.end();
      await client.end();
    }
  }
);
