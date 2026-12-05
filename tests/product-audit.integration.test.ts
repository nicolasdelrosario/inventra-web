import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { setTimeout as wait } from "node:timers/promises";

const databaseUrl = process.env.TEST_PRODUCT_AUDIT_DATABASE_URL;

test("product creation and audit event roll back together in PostgreSQL", {
  skip: !databaseUrl ? "Set TEST_PRODUCT_AUDIT_DATABASE_URL to an empty disposable loopback PostgreSQL database" : false,
}, async (context) => {
  const url = new URL(databaseUrl!);
  assert.ok(["127.0.0.1", "localhost", "::1"].includes(url.hostname));
  assert.equal(url.pathname, "/product_audit_test");
  assert.equal(process.env.INTEGRATION_ALLOW_SCHEMA_RESET, "1");
  Object.assign(process.env, {
    NODE_ENV: "test", DATABASE_URL: databaseUrl, JWT_SECRET: "product-audit-integration-only-secret",
    NEXT_PUBLIC_API_URL: "http://localhost:3000",
  });

  const { Client } = await import("pg");
  const client = new Client({ connectionString: databaseUrl });
  await client.connect();
  let appDb: (typeof import("../src/server/db"))["db"] | undefined;
  const marker = randomUUID();
  try {
    const tables = await client.query("select table_name from information_schema.tables where table_schema='public' and table_type='BASE TABLE'");
    assert.equal(tables.rowCount, 0, "test database must be empty before Drizzle bootstrap");
    const drizzleSchema = execFileSync("./node_modules/.bin/drizzle-kit", ["export", "--dialect", "postgresql", "--schema", "./src/server/db/schema.ts"], { encoding: "utf8", env: process.env });
    await client.query(drizzleSchema);
    const [
      { db },
      schema,
      { ProductsService },
      { createProductSchema },
      { ProductVariantsService },
      { ConflictError },
      { ProductOptionsService },
    ] = await Promise.all([
      import("../src/server/db"), import("../src/server/db/schema"),
      import("../src/models/products/mvc/service"), import("../src/models/products/schemas"),
      import("../src/models/product-variants/mvc/service"),
      import("../src/core/errors"),
      import("../src/models/product-options/mvc/service"),
    ]);
    appDb = db;
    const [company] = await db.insert(schema.companies).values({ name: marker, country: "PE" }).returning();
    const [user] = await db.insert(schema.users).values({ name: marker, paternalLastName: "Audit", maternalLastName: "Test", email: `${marker}@example.test`, password: "not-a-login" }).returning();
    assert.ok(company && user);

    const input = createProductSchema.parse({
      name: "Audit product", sku: `${marker}-sku`, hasVariants: false, hasLots: false,
      minStock: 0, maxStock: 1, costPriceCents: 1, salePriceCents: 2, isActive: true,
    });
    const product = await ProductsService.create(input, company.id, user.id);
    const standardVariants = await ProductVariantsService.getOptionsByProduct(product.id, company.id);
    assert.deepEqual(
      standardVariants.map(({ name, sku, costPriceCents, salePriceCents }) => ({ name, sku, costPriceCents, salePriceCents })),
      [{ name: "Estándar", sku: input.sku, costPriceCents: input.costPriceCents, salePriceCents: input.salePriceCents }]
    );
    const events = await client.query("select actor_type, actor_id, action, entity_type, entity_id, before_data, after_data from audit_events where entity_id=$1", [product.id]);
    assert.deepEqual(events.rows[0], {
      actor_type: "user", actor_id: user.id, action: "create", entity_type: "products", entity_id: product.id,
      before_data: null,
      after_data: { id: product.id, categoryId: null, unitOfMeasureId: null, hasVariants: false, hasLots: false, minStock: 0, maxStock: 1, costPriceCents: 1, salePriceCents: 2, isActive: true, tagIds: [], customFieldIds: [], customFieldValuesTouched: false },
    });

    const [foreignCompany] = await db.insert(schema.companies).values({ name: `${marker}-foreign`, country: "PE" }).returning();
    assert.ok(foreignCompany);
    const catalogCode = { sku: input.sku, barcode: `${marker}-barcode` };
    const foreignProduct = await ProductsService.create({ ...input, ...catalogCode }, foreignCompany.id, user.id);
    assert.equal((await ProductVariantsService.getOptionsByProduct(foreignProduct.id, foreignCompany.id))[0]?.sku, input.sku);
    assert.deepEqual(await ProductVariantsService.getOptionsByProduct(foreignProduct.id, company.id), []);
    await assert.rejects(ProductsService.update(foreignProduct.id, { ...input, name: "Cross-tenant attempt" }, company.id, user.id), /Producto no encontrado/);
    assert.equal((await client.query("select count(*)::int as count from audit_events where company_id=$1 and entity_id=$2", [company.id, foreignProduct.id])).rows[0].count, 0);
    assert.equal((await client.query("select name from products where id=$1", [foreignProduct.id])).rows[0].name, "Audit product");

    const otherProduct = await ProductsService.create(
      { ...input, ...catalogCode, sku: `${marker}-other-sku`, hasVariants: true },
      company.id,
      user.id
    );
    assert.deepEqual(await ProductVariantsService.getOptionsByProduct(otherProduct.id, company.id), []);
    await assert.rejects(
      ProductsService.create(input, company.id, user.id),
      (error) => error instanceof ConflictError && error.message.includes(input.sku)
    );
    await assert.rejects(
      ProductsService.create({ ...input, ...catalogCode, sku: `${marker}-new-sku` }, company.id, user.id),
      (error) => error instanceof ConflictError && /código de barras/.test(error.message)
    );
    const auditCount = async () =>
      (await client.query("select count(*)::int as count from audit_events where company_id=$1", [company.id])).rows[0].count;
    const beforeConflict = await auditCount();
    await assert.rejects(
      ProductsService.update(product.id, { ...input, sku: otherProduct.sku }, company.id, user.id),
      (error) => error instanceof ConflictError && error.message.includes(otherProduct.sku)
    );
    assert.equal(await auditCount(), beforeConflict);
    assert.equal((await client.query("select sku from products where id=$1", [product.id])).rows[0].sku, input.sku);

    const variant = {
      name: "Catalog variant", sku: `${marker}-variant`, optionValueIds: [],
      costPriceCents: 1250, salePriceCents: 1525, isActive: true,
    };
    await ProductVariantsService.create(otherProduct.id, variant, company.id);
    await ProductVariantsService.create(foreignProduct.id, variant, foreignCompany.id);
    await assert.rejects(
      ProductsService.create({ ...input, sku: variant.sku }, company.id, user.id),
      (error) => error instanceof ConflictError && error.message.includes(variant.sku)
    );
    assert.equal(await auditCount(), beforeConflict);
    assert.equal((await client.query("select count(*)::int as count from products where company_id=$1 and sku=$2", [company.id, variant.sku])).rows[0].count, 0);
    await assert.rejects(
      ProductVariantsService.create(otherProduct.id, variant, company.id),
      (error) => error instanceof ConflictError && error.message.includes(variant.sku)
    );
    const otherVariant = await ProductVariantsService.create(
      otherProduct.id,
      { ...variant, sku: `${marker}-other-variant` },
      company.id
    );
    await assert.rejects(
      ProductVariantsService.update(otherVariant.id, variant, company.id),
      (error) => error instanceof ConflictError && error.message.includes(variant.sku)
    );
    await assert.rejects(
      ProductVariantsService.bulkCreate(otherProduct.id, {
        variants: [{ ...variant, sku: `${marker}-rolled-back-variant` }, variant],
      }, company.id),
      (error) => error instanceof ConflictError && error.message.includes(variant.sku)
    );
    const variants = (await client.query(
      "select sku from product_variants where company_id=$1 order by sku",
      [company.id]
    )).rows.map(({ sku }) => sku);
    assert.deepEqual(variants, [input.sku, otherVariant.sku, variant.sku].sort());

    await db.insert(schema.attachments).values({ companyId: company.id, productId: product.id, bucketName: "test", objectKey: `${marker}/file`, fileName: "file.pdf", mimeType: "application/pdf", sizeBytes: 1, status: "ready" });

    const [tag] = await db.insert(schema.tags).values({ companyId: company.id, name: "Audit tag", color: "#ffffff" }).returning();
    assert.ok(tag);
    await ProductsService.update(product.id, { ...input, tagIds: [tag.id] }, company.id, user.id);
    const tagOnly = (await client.query("select before_data, after_data from audit_events where entity_id=$1 and action='update'", [product.id])).rows[0];
    assert.deepEqual(tagOnly.before_data.tagIds, []);
    assert.deepEqual(tagOnly.after_data.tagIds, [tag.id]);
    await ProductsService.update(product.id, { ...input, name: "Updated audit product", tagIds: [tag.id] }, company.id, user.id);
    const textChange = (await client.query("select before_data, after_data from audit_events where entity_id=$1 and action='update' order by created_at desc limit 1", [product.id])).rows[0];
    assert.deepEqual(textChange.after_data.changedFields, ["name"]);
    assert.equal(JSON.stringify(textChange).includes("Updated audit product"), false);
    await ProductsService.update(product.id, { ...input, name: "Updated audit product", tagIds: [tag.id] }, company.id, user.id);
    const unchangedText = (await client.query("select after_data from audit_events where entity_id=$1 and action='update' order by created_at desc limit 1", [product.id])).rows[0];
    assert.deepEqual(unchangedText.after_data.changedFields, []);

    const [customField] = await db.insert(schema.productCustomFieldDefinitions).values({ companyId: company.id, name: "Keep me", fieldType: "text" }).returning();
    assert.ok(customField);
    await ProductsService.update(product.id, { ...input, tagIds: [tag.id], customFieldValues: { [customField.id]: "sensitive-custom-value" } }, company.id, user.id);
    const customOnly = (await client.query("select before_data, after_data from audit_events where entity_id=$1 and action='update' and before_data->'customFieldIds'='[]'::jsonb and after_data->'customFieldIds'=$2::jsonb", [product.id, JSON.stringify([customField.id])])).rows[0];
    assert.deepEqual(customOnly.before_data.customFieldIds, []);
    assert.deepEqual(customOnly.after_data.customFieldIds, [customField.id]);
    assert.equal(customOnly.after_data.customFieldValuesTouched, true);
    assert.equal(JSON.stringify(customOnly).includes("sensitive-custom-value"), false);
    await ProductsService.update(product.id, { ...input, tagIds: [tag.id], customFieldValues: { [customField.id]: "changed-custom-value" } }, company.id, user.id);
    const changedCustomValue = (await client.query("select before_data, after_data from audit_events where entity_id=$1 and action='update' and before_data->'customFieldIds'=$2::jsonb and after_data->'customFieldIds'=$2::jsonb", [product.id, JSON.stringify([customField.id])])).rows[0];
    assert.deepEqual(changedCustomValue.before_data.customFieldIds, changedCustomValue.after_data.customFieldIds);
    assert.equal(changedCustomValue.after_data.customFieldValuesTouched, true);
    assert.equal(JSON.stringify(changedCustomValue).includes("changed-custom-value"), false);
    assert.equal((await db.select().from(schema.productCustomFieldValues).where((await import("drizzle-orm")).eq(schema.productCustomFieldValues.productId, product.id))).length, 1);
    assert.equal((await db.select().from(schema.attachments).where((await import("drizzle-orm")).eq(schema.attachments.productId, product.id))).length, 1);
    await assert.rejects(ProductsService.delete(product.id, company.id, user.id));
    await db.delete(schema.attachments).where((await import("drizzle-orm")).eq(schema.attachments.productId, product.id));

    await client.query(`CREATE FUNCTION reject_product_audit() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'audit unavailable'; END $$`);
    await client.query("CREATE TRIGGER reject_product_audit BEFORE INSERT ON audit_events FOR EACH ROW EXECUTE FUNCTION reject_product_audit()");
    await assert.rejects(ProductsService.update(product.id, { ...input, tagIds: [], customFieldValues: { [customField.id]: "rollback-secret" } }, company.id, user.id));
    assert.equal((await db.select().from(schema.taggings).where((await import("drizzle-orm")).eq(schema.taggings.entityId, product.id))).length, 1);
    assert.equal((await db.select().from(schema.productCustomFieldValues).where((await import("drizzle-orm")).eq(schema.productCustomFieldValues.productId, product.id)))[0]?.textValue, "changed-custom-value");
    await assert.rejects(ProductsService.delete(product.id, company.id, user.id));
    assert.equal((await db.select().from(schema.products).where((await import("drizzle-orm")).eq(schema.products.id, product.id))).length, 1);
    await assert.rejects(
      ProductsService.create({ ...input, sku: `${marker}-rollback` }, company.id, user.id),
      (error) => String((error as Error).cause).includes("audit unavailable")
    );
    assert.equal((await client.query("select count(*)::int as count from products where sku=$1", [`${marker}-rollback`])).rows[0].count, 0);
    assert.equal((await client.query("select count(*)::int as count from product_variants where sku=$1", [`${marker}-rollback`])).rows[0].count, 0);
    await client.query("DROP TRIGGER reject_product_audit ON audit_events");
    await client.query("DROP FUNCTION reject_product_audit()");
    await ProductsService.delete(product.id, company.id, user.id);
    assert.deepEqual((await client.query("select action, actor_id from audit_events where entity_id=$1 order by action", [product.id])).rows, [
      { action: "create", actor_id: user.id },
      { action: "delete", actor_id: user.id },
      { action: "update", actor_id: user.id },
      { action: "update", actor_id: user.id },
      { action: "update", actor_id: user.id },
      { action: "update", actor_id: user.id },
      { action: "update", actor_id: user.id },
    ]);

    await context.test("simple products update only shared standard variant fields atomically", async () => {
      const original = { ...input, sku: `${marker}-shared` };
      const simple = await ProductsService.create(original, company.id, user.id);
      const variantsForProduct = () => ProductVariantsService.getOptionsByProduct(simple.id, company.id);
      const [standard] = await variantsForProduct();
      assert.ok(standard);
      const futureRevision = new Date(Date.now() + 60_000);
      await client.query("update product_variants set updated_at = $1 where id = $2", [futureRevision, standard.id]);

      const revision = { ...original, sku: `${marker}-shared-new`, costPriceCents: 900, salePriceCents: 1200 };
      await ProductsService.update(simple.id, revision, company.id, user.id);
      const readStandard = async () => (await variantsForProduct()).find(({ id }) => id === standard.id);
      assert.deepEqual(
        (await variantsForProduct()).map(({ id, sku, costPriceCents, salePriceCents }) => ({
          id, sku, costPriceCents, salePriceCents,
        })),
        [{ id: standard.id, sku: revision.sku, costPriceCents: 900, salePriceCents: 1200 }]
      );
      const synced = await readStandard();
      assert.ok(synced && synced.updatedAt.getTime() > futureRevision.getTime());
      await assert.rejects(ProductVariantsService.update(standard.id, {
        sku: standard.sku, name: "Older draft", isActive: true, optionValueIds: [],
        costPriceCents: standard.costPriceCents, salePriceCents: standard.salePriceCents,
        expectedUpdatedAt: futureRevision.toISOString(),
      }, company.id), { code: "PRODUCT_VARIANT_REVISION_CONFLICT" });
      assert.deepEqual(await readStandard(), synced);

      const countBeforeCollision = await auditCount();
      await assert.rejects(
        ProductsService.update(simple.id, { ...revision, sku: variant.sku, costPriceCents: 950 }, company.id, user.id),
        (error) => error instanceof ConflictError && error.message.includes(variant.sku)
      );
      assert.equal(await auditCount(), countBeforeCollision);
      const savedAfterCollision = (await client.query(
        "select sku, cost_price_cents from products where id=$1", [simple.id]
      )).rows[0];
      assert.deepEqual(savedAfterCollision, { sku: revision.sku, cost_price_cents: 900 });
      assert.equal((await readStandard())?.costPriceCents, 900);

      await ProductVariantsService.update(standard.id, {
        sku: revision.sku, name: standard.name, isActive: true, optionValueIds: [],
        costPriceCents: 900, salePriceCents: 1250,
      }, company.id);
      const revisedAgain = { ...revision, costPriceCents: 975, salePriceCents: 1500 };
      await ProductsService.update(simple.id, revisedAgain, company.id, user.id);
      const customized = await readStandard();
      assert.equal(customized?.costPriceCents, 975);
      assert.equal(customized?.salePriceCents, 1250);

      await ProductVariantsService.create(simple.id, { ...variant, sku: `${marker}-additional` }, company.id);
      await ProductsService.update(simple.id, { ...revisedAgain, costPriceCents: 1100 }, company.id, user.id);
      assert.deepEqual(await readStandard(), customized);
    });

    await context.test("only one variant edit can save data and options from the same revision", async () => {
      const parent = await ProductsService.create({ ...input, sku: `${marker}-variant-revision`, hasVariants: true }, company.id, user.id);
      const [option] = await db.insert(schema.productOptions).values({ companyId: company.id, productId: parent.id, name: "Talla" }).returning();
      assert.ok(option);
      const choices = await db.insert(schema.productOptionValues).values(["S", "M"].map((value) => ({
        companyId: company.id, optionId: option.id, value,
      }))).returning();
      const initial = { ...variant, sku: `${marker}-editable-variant` };
      const edited = await ProductVariantsService.create(parent.id, initial, company.id);
      const futureRevision = new Date(Date.now() + 60_000);
      await client.query("update product_variants set updated_at = $1 where id = $2", [futureRevision, edited.id]);
      const changes = choices.map(({ id, value }, index) => ({
        ...initial, name: `Talla ${value}`, costPriceCents: 100 + index, optionValueIds: [id],
        expectedUpdatedAt: futureRevision.toISOString(),
      }));

      const results = await Promise.allSettled(changes.map((change) => ProductVariantsService.update(edited.id, change, company.id)));
      const winner = results.find((result) => result.status === "fulfilled");
      const rejection = results.find((result) => result.status === "rejected");
      assert.ok(winner?.status === "fulfilled" && rejection?.status === "rejected");
      assert.equal(rejection.reason?.code, "PRODUCT_VARIANT_REVISION_CONFLICT");
      assert.ok(winner.value.updatedAt.getTime() > futureRevision.getTime());
      const expected = changes.find((change) => change.name === winner.value.name);
      assert.ok(expected);
      const stored = () => client.query(
        "select v.name, v.cost_price_cents, vv.option_value_id from product_variants v join variant_values vv on vv.variant_id=v.id and vv.company_id=v.company_id where v.id=$1",
        [edited.id]
      ).then(({ rows }) => rows);
      const storedVariant = [{ name: expected.name, cost_price_cents: expected.costPriceCents, option_value_id: expected.optionValueIds[0] }];
      assert.deepEqual(await stored(), storedVariant);

      const obsolete = changes.find((change) => change !== expected);
      assert.ok(obsolete);
      await client.query("delete from product_option_values where id=$1 and company_id=$2", [obsolete.optionValueIds[0], company.id]);
      await assert.rejects(ProductVariantsService.update(edited.id, obsolete, company.id), { code: "PRODUCT_VARIANT_REVISION_CONFLICT" });
      await assert.rejects(ProductVariantsService.update(edited.id, {
        ...expected, expectedUpdatedAt: winner.value.updatedAt.toISOString(),
      }, foreignCompany.id), /Variante no encontrada/);
      assert.deepEqual(await stored(), storedVariant);
    });

    await context.test("saving an option revision twice preserves the winning values and their identities", async () => {
      const option = await ProductOptionsService.create(otherProduct.id, { name: "Talla", values: ["S", "M"] }, company.id);
      const futureRevision = new Date(Date.now() + 60_000);
      await client.query("update product_options set updated_at = $1 where id = $2", [futureRevision, option.id]);
      const expectedUpdatedAt = futureRevision.toISOString();
      const changes = [
        { name: "Talla habitual", values: ["S", "L"], expectedUpdatedAt },
        { name: "Talla ampliada", values: ["S", "XL"], expectedUpdatedAt },
      ];
      const results = await Promise.allSettled(changes.map((change) => ProductOptionsService.update(option.id, change, company.id)));
      const winner = results.find((result) => result.status === "fulfilled");
      const rejection = results.find((result) => result.status === "rejected");
      assert.ok(winner?.status === "fulfilled" && rejection?.status === "rejected");
      assert.equal(rejection.reason?.code, "PRODUCT_OPTION_REVISION_CONFLICT");
      assert.ok(winner.value.updatedAt.getTime() > futureRevision.getTime());
      const expected = changes.find((change) => change.name === winner.value.name);
      assert.ok(expected);
      const read = async () => (await ProductOptionsService.getAllByProduct(otherProduct.id, company.id))
        .find(({ id }) => id === option.id);
      const saved = await read();
      assert.equal(saved?.name, expected.name);
      assert.deepEqual(saved?.values.map(({ value }) => value).sort(), [...expected.values].sort());
      assert.equal(saved?.values.find(({ value }) => value === "S")?.id, option.values.find(({ value }) => value === "S")?.id);
      await assert.rejects(ProductOptionsService.update(option.id, {
        ...expected, expectedUpdatedAt: winner.value.updatedAt.toISOString(),
      }, foreignCompany.id), /Opción no encontrada/);
      assert.deepEqual(await read(), saved);
      const legacy = await ProductOptionsService.update(option.id, { name: "Talla guardada", values: expected.values }, company.id);
      assert.ok(legacy.updatedAt.getTime() > winner.value.updatedAt.getTime());
      assert.deepEqual((await read())?.values, saved?.values);
    });

    await context.test("legacy empty option values remain editable but cannot enter a generation batch", async () => {
      const [legacy] = await db.insert(schema.productOptions).values({
        companyId: company.id, productId: otherProduct.id, name: "",
      }).returning();
      assert.ok(legacy);
      const [empty, usable] = await db.insert(schema.productOptionValues).values(["", "Azul"].map((value) => ({
        companyId: company.id, optionId: legacy.id, value,
      }))).returning();
      assert.ok(empty && usable);

      const read = async () => (await ProductOptionsService.getAllByProduct(otherProduct.id, company.id))
        .find(({ id }) => id === legacy.id);
      const manual = await ProductVariantsService.create(otherProduct.id, {
        ...variant, sku: `${marker}-legacy-empty`, optionValueIds: [empty.id],
      }, company.id);
      await ProductOptionsService.update(legacy.id, { name: "Color de muestra", values: ["", "Azul", "Verde"] }, company.id);
      const saved = await read();
      assert.equal(saved?.values.find(({ value }) => value === "")?.id, empty.id);
      assert.equal((await client.query("select option_value_id from variant_values where variant_id=$1", [manual.id])).rows[0].option_value_id, empty.id);
      await assert.rejects(ProductOptionsService.update(legacy.id, { name: "Color de muestra", values: ["Azul"] }, company.id), /Conserva el valor vacío/);
      assert.deepEqual(await read(), saved);

      const clean = await ProductOptionsService.create(otherProduct.id, { name: "Material de muestra", values: ["Natural"] }, company.id);
      const sameName = (error: unknown) => error instanceof ConflictError && /Ya existe una opción/.test(error.message);
      await assert.rejects(ProductOptionsService.create(otherProduct.id, { name: "Color de muestra", values: ["Rojo"] }, company.id), sameName);
      await assert.rejects(ProductOptionsService.update(clean.id, { name: "Color de muestra", values: ["Natural"] }, company.id), sameName);
      await assert.rejects(ProductOptionsService.update(clean.id, { name: "Cambio inválido", values: ["Natural", ""] }, company.id), /Escribe un valor con contenido/);
      assert.deepEqual((await ProductOptionsService.getAllByProduct(otherProduct.id, company.id)).find(({ id }) => id === clean.id), clean);

      const bulk = { ...variant, sku: `${marker}-legacy-bulk`, optionValueIds: [usable.id] };
      await assert.rejects(ProductVariantsService.bulkCreate(otherProduct.id, { variants: [
        bulk, { ...bulk, sku: `${bulk.sku}-empty`, optionValueIds: [empty.id] },
      ] }, company.id), (error) => error instanceof ConflictError && /generación incluye un valor vacío/.test(error.message));
      assert.equal((await client.query("select count(*)::int as count from product_variants where company_id=$1 and sku like $2", [company.id, `${bulk.sku}%`])).rows[0].count, 0);
      assert.equal((await ProductVariantsService.bulkCreate(otherProduct.id, { variants: [bulk] }, company.id)).length, 1);
    });

    await context.test("generation previews missing combinations and rejects concurrent or outdated requests atomically", async () => {
      const parent = await ProductsService.create({ ...input, sku: `${marker}-pending`, hasVariants: true }, company.id, user.id);
      const color = await ProductOptionsService.create(parent.id, { name: "Color", values: ["Azul", "Rojo"] }, company.id);
      const size = await ProductOptionsService.create(parent.id, { name: "Talla", values: ["S", "M"] }, company.id);
      const [blue, red] = color.values;
      const [small, medium] = size.values;
      assert.ok(blue && red && small && medium);
      const inactive = await ProductVariantsService.create(parent.id, {
        ...variant, sku: `${marker}-renamed-variant`, isActive: false,
        optionValueIds: [medium.id, blue.id.toUpperCase()],
      }, company.id);

      await assert.rejects(ProductVariantsService.getGenerationPreview(parent.id, foreignCompany.id), /Referencia no encontrada/);
      const initial = await ProductVariantsService.getGenerationPreview(parent.id, company.id);
      assert.equal(initial.existingCount, 1);
      assert.equal(initial.costPriceCents, input.costPriceCents);
      assert.deepEqual(initial.variants.map(({ name }) => name).sort(), ["Azul / S", "Rojo / M", "Rojo / S"]);
      const target = (ids: string[], suffix: string) => ({ ...variant, sku: `${marker}-${suffix}`, optionValueIds: ids });
      const existingIds = [blue.id, medium.id];
      const redMedium = [red.id, medium.id];
      const blueSmall = [blue.id, small.id];
      const combinationConflict = { code: "PRODUCT_VARIANT_COMBINATION_CONFLICT" };
      await assert.rejects(ProductVariantsService.bulkCreate(parent.id, { onlyMissingCombinations: true, variants: [
        target(blueSmall, "do-not-generate-valid"), target(existingIds, "do-not-generate-inactive"),
      ] }, company.id), combinationConflict);
      assert.deepEqual(await ProductVariantsService.getGenerationPreview(parent.id, company.id), initial);

      const results = await Promise.allSettled(["generation-one", "generation-two"].map((suffix) =>
        ProductVariantsService.bulkCreate(parent.id, { onlyMissingCombinations: true, variants: [target(redMedium, suffix)] }, company.id)
      ));
      assert.equal(results.filter(({ status }) => status === "fulfilled").length, 1);
      assert.equal(results.find((result) => result.status === "rejected")?.reason?.code, combinationConflict.code);
      await ProductVariantsService.bulkCreate(parent.id, { variants: [target(redMedium, "generation-legacy")] }, company.id);
      const after = await ProductVariantsService.getGenerationPreview(parent.id, company.id);
      assert.equal(after.existingCount, 2);
      assert.deepEqual(after.variants.map(({ name }) => name).sort(), ["Azul / S", "Rojo / S"]);
      const activeOrInactive = await ProductVariantsService.getOptionsByProduct(parent.id, company.id, { includeInactive: "true" });
      assert.equal(activeOrInactive.length, 3);
      assert.equal(activeOrInactive.find(({ id }) => id === inactive.id)?.sku, inactive.sku);

      await ProductOptionsService.create(parent.id, { name: "Acabado", values: ["Mate"] }, company.id);
      await assert.rejects(ProductVariantsService.bulkCreate(parent.id, { onlyMissingCombinations: true, variants: [
        target(blueSmall, "obsolete-generation"),
      ] }, company.id), (error) => error instanceof ConflictError && error.code === combinationConflict.code && /Las opciones del producto cambiaron/.test(error.message));
      const refreshed = await ProductVariantsService.getGenerationPreview(parent.id, company.id);
      assert.equal(refreshed.existingCount, 0);
      assert.equal(refreshed.variants.length, 4);
    });

    await context.test("two saves of one revision apply a single catalog and audit change", async () => {
      const original = { ...input, sku: `${marker}-revision`, maxStock: 100 };
      const edited = await ProductsService.create(original, company.id, user.id);
      const [definition] = await db.insert(schema.productCustomFieldDefinitions).values({
        companyId: company.id, name: "Revision note", fieldType: "text",
      }).returning();
      assert.ok(definition);

      const futureRevision = new Date(Date.now() + 60_000);
      await client.query("update products set updated_at = $1 where id = $2", [futureRevision, edited.id]);
      const expectedUpdatedAt = futureRevision.toISOString();
      const competingEdits = [
        { ...original, name: "Edit with a tag", minStock: 8, costPriceCents: 500, tagIds: [tag.id], customFieldValues: { [definition.id]: "first" }, expectedUpdatedAt },
        { ...original, name: "Edit with a different cost", minStock: 14, costPriceCents: 900, tagIds: [], customFieldValues: { [definition.id]: "second" }, expectedUpdatedAt },
      ];
      const countBefore = await auditCount();
      const results = await Promise.allSettled(competingEdits.map((data) => ProductsService.update(edited.id, data, company.id, user.id)));
      const winnerIndex = results.findIndex(({ status }) => status === "fulfilled");
      const winner = competingEdits[winnerIndex];
      const rejected = results.find(({ status }) => status === "rejected");
      assert.ok(winner && rejected?.status === "rejected");
      assert.ok(rejected.reason instanceof ConflictError);
      assert.equal(rejected.reason.code, "PRODUCT_REVISION_CONFLICT");

      const saved = await ProductsService.getById(edited.id, company.id);
      assert.deepEqual([saved.name, saved.minStock, saved.costPriceCents], [winner.name, winner.minStock, winner.costPriceCents]);
      assert.deepEqual(saved.tags.map(({ id }) => id), winner.tagIds);
      assert.equal(saved.customFieldValues.find(({ id }) => id === definition.id)?.value, winner.customFieldValues[definition.id]);
      assert.ok(saved.updatedAt.getTime() > futureRevision.getTime());
      const [savedVariant] = await ProductVariantsService.getOptionsByProduct(edited.id, company.id);
      assert.equal(savedVariant?.costPriceCents, winner.costPriceCents);
      assert.equal(await auditCount(), countBefore + 1);
    });

    await context.test("custom values can be edited independently while a stale value is rejected", async () => {
      const original = { ...input, sku: `${marker}-field-revision` };
      const edited = await ProductsService.create(original, company.id, user.id);
      const [first, second] = await db.insert(schema.productCustomFieldDefinitions).values([
        { companyId: company.id, name: "First field to compare", fieldType: "text" },
        { companyId: company.id, name: "Second field to compare", fieldType: "number" },
      ]).returning();
      assert.ok(first && second);
      const expectedUpdatedAt = edited.updatedAt.toISOString();
      const change = { ...original, expectedUpdatedAt };
      await ProductsService.update(edited.id, {
        ...change, customFieldValues: { [first.id]: "saved" }, expectedCustomFieldValues: { [first.id]: null },
      }, company.id, user.id);
      const independent = await ProductsService.update(edited.id, {
        ...change, customFieldValues: { [second.id]: 0 }, expectedCustomFieldValues: { [second.id]: null },
      }, company.id, user.id);
      assert.equal(independent.updatedAt.toISOString(), expectedUpdatedAt);

      const countBefore = await auditCount();
      await assert.rejects(ProductsService.update(edited.id, {
        ...change, customFieldValues: { [first.id]: "stale" }, expectedCustomFieldValues: { [first.id.toUpperCase()]: null },
      }, company.id, user.id), (error: unknown) => error instanceof ConflictError && error.code === "PRODUCT_REVISION_CONFLICT");
      const saved = await ProductsService.getById(edited.id, company.id);
      assert.deepEqual(Object.fromEntries(saved.customFieldValues.map(({ id, value }) => [id, value])), {
        [first.id]: "saved", [second.id]: 0,
      });
      assert.equal(await auditCount(), countBefore);
    });

    await context.test("the product detail keeps catalog, tags, custom fields and stock in one snapshot", async () => {
      const source = await ProductsService.create({
        ...input, name: "Nombre anterior", sku: `${marker}-detail-snapshot`,
      }, company.id, user.id);
      const [variant] = await ProductVariantsService.getOptionsByProduct(source.id, company.id);
      const [warehouse] = await db.insert(schema.warehouses).values({
        companyId: company.id, name: "Almacén de lectura de producto",
      }).returning({ id: schema.warehouses.id });
      assert.ok(variant && warehouse);
      const [position] = await db.insert(schema.stock).values({
        companyId: company.id, productId: source.id, variantId: variant.id, warehouseId: warehouse.id,
        quantity: 2, reservedQuantity: 1,
      }).returning({ id: schema.stock.id });
      assert.ok(position);
      const [definition] = await db.insert(schema.productCustomFieldDefinitions).values({
        companyId: company.id, name: "Campo de lectura de producto", fieldType: "text",
      }).returning({ id: schema.productCustomFieldDefinitions.id });
      assert.ok(definition);

      const { rows: [connection] } = await client.query<{ pid: number }>("select pg_backend_pid() as pid");
      assert.ok(connection);
      await client.query("begin");
      let reading: ReturnType<typeof ProductsService.getDetail> | undefined;
      try {
        await client.query("lock table taggings in access exclusive mode");
        reading = ProductsService.getDetail(source.id, company.id, true);
        const deadline = Date.now() + 5_000;
        for (;;) {
          const { rows: [waiter] } = await client.query<{ blocked: boolean }>(`
            select exists (select 1 from pg_stat_activity
              where datname = current_database() and $1 = any(pg_blocking_pids(pid))) as blocked
          `, [connection.pid]);
          if (waiter?.blocked) break;
          assert.ok(Date.now() < deadline, "The catalog read should wait before reading tags");
          await wait(20);
        }
        await client.query("update products set name = 'Nombre actualizado' where id = $1", [source.id]);
        await client.query("insert into taggings (company_id, entity_type, entity_id, tag_id) values ($1, 'product', $2, $3)", [company.id, source.id, tag.id]);
        await client.query(`
          insert into product_custom_field_values (company_id, product_id, definition_id, field_type, text_value)
          values ($1, $2, $3, 'text', 'Valor actualizado')
        `, [company.id, source.id, definition.id]);
        await client.query("update stock set quantity = 5 where id = $1", [position.id]);
        await client.query("commit");
      } catch (error) {
        await client.query("rollback");
        await reading?.catch(() => undefined);
        throw error;
      }

      const detail = await reading;
      assert.equal(detail.product.name, "Nombre anterior");
      assert.deepEqual(detail.product.tags, []);
      assert.deepEqual(detail.product.customFieldValues, []);
      assert.deepEqual(detail.stock, { quantity: 2, reservedQuantity: 1, transferableQuantity: 1 });

      const latest = await ProductsService.getDetail(source.id, company.id, true);
      assert.equal(latest.product.name, "Nombre actualizado");
      assert.deepEqual(latest.product.tags.map(({ id }) => id), [tag.id]);
      assert.deepEqual(latest.product.customFieldValues.map(({ value }) => value), ["Valor actualizado"]);
      assert.deepEqual(latest.stock, { quantity: 5, reservedQuantity: 1, transferableQuantity: 4 });
      assert.equal((await ProductsService.getDetail(source.id, company.id, false)).stock, undefined);
      await assert.rejects(ProductsService.getDetail(source.id, foreignCompany.id, true), /Producto no encontrado/);
    });

  } finally {
    if (appDb) {
      await client.query("DROP TRIGGER IF EXISTS reject_product_audit ON audit_events");
      await client.query("DROP FUNCTION IF EXISTS reject_product_audit()");
      await client.query("DELETE FROM attachments WHERE company_id IN (SELECT id FROM companies WHERE name=$1)", [marker]);
      await client.query("DELETE FROM audit_events WHERE company_id IN (SELECT id FROM companies WHERE name LIKE $1)", [`${marker}%`]);
      await client.query("DELETE FROM product_custom_field_values WHERE company_id IN (SELECT id FROM companies WHERE name=$1)", [marker]);
      await client.query("DELETE FROM stock WHERE company_id IN (SELECT id FROM companies WHERE name=$1)", [marker]);
      await client.query("DELETE FROM companies WHERE name LIKE $1", [`${marker}%`]);
      await client.query("DELETE FROM users WHERE email=$1", [`${marker}@example.test`]);
      await appDb.$client.end();
    }
    await client.end();
  }
});
