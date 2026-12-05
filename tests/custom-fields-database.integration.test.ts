import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { setTimeout as wait } from "node:timers/promises";

import { CustomFieldDefinitionsChangedError } from "../src/models/custom-fields/definition-conflict";
import { prepareTestSchema } from "./helpers/postgres-schema";

const databaseUrl = process.env.TEST_CUSTOM_FIELDS_DATABASE_URL;

test("custom fields tenant, type, restrict and concurrent-delete constraints", {
  skip: !databaseUrl ? "Set TEST_CUSTOM_FIELDS_DATABASE_URL to isolated loopback PostgreSQL" : false,
}, async () => {
  const url = new URL(databaseUrl!);
  assert.ok(["127.0.0.1", "localhost", "::1"].includes(url.hostname));
  assert.equal(url.pathname, "/custom_fields_test");
  assert.equal(process.env.INTEGRATION_ALLOW_SCHEMA_RESET, "1");
  const { Client } = await import("pg");
  const first = new Client({ connectionString: databaseUrl });
  const companyA = randomUUID();
  const companyB = randomUUID();
  const product = randomUUID();
  const secondProduct = randomUUID();
  const foreignProduct = randomUUID();
  let appDb: { $client: { end: () => Promise<void> } } | undefined;
  let fixturesCreated = false;
  try {
    await first.connect();
    await prepareTestSchema(first, databaseUrl!, [
      "companies", "products", "product_custom_field_definitions", "product_custom_field_values",
    ]);
    await first.query("insert into companies (id,name,country) values ($1,'A','PE'),($2,'B','PE')", [companyA, companyB]);
    fixturesCreated = true;
    await first.query("insert into products (id,company_id,sku,name) values ($1,$2,'SKU-A','A'),($3,$4,'SKU-B','B'),($5,$2,'SKU-C','C')", [product, companyA, foreignProduct, companyB, secondProduct]);
    const defs = new Map<string, string>();
    for (const fieldType of ["text", "number", "date", "boolean"]) {
      const id = "a" + randomUUID().slice(1);
      defs.set(fieldType, id);
      await first.query("insert into product_custom_field_definitions (id,company_id,name,field_type) values ($1,$2,$3,$4)", [id, companyA, fieldType, fieldType]);
      const columns: Record<string, [string, unknown]> = {
        text: ["text_value", ""], number: ["number_value", 0], date: ["date_value", "2024-02-29"], boolean: ["boolean_value", false],
      };
      const [column, value] = columns[fieldType]!;
      await first.query(`insert into product_custom_field_values (company_id,product_id,definition_id,field_type,${column}) values ($1,$2,$3,$4,$5)`, [companyA, product, id, fieldType, value]);
    }
    Object.assign(process.env, {
      NODE_ENV: "test", DATABASE_URL: databaseUrl, JWT_SECRET: "isolated-integration-test-secret",
      COOKIE_SECURE: "false", NEXT_PUBLIC_API_URL: "http://localhost:3000",
    });
    const [{ CustomFieldsService }, { ProductsService }, { productsSearchParamsCache }, { db }] =
      await Promise.all([
        import("../src/models/custom-fields/mvc/service"),
        import("../src/models/products/mvc/service"),
        import("../src/models/products/schemas"),
        import("../src/server/db"),
      ]);
    appDb = db;
    const validValues = { [defs.get("text")!]: "", [defs.get("number")!]: 0, [defs.get("date")!]: "2024-02-29", [defs.get("boolean")!]: false };
    await db.transaction((tx) => CustomFieldsService.saveProductValues(tx, product, companyA, validValues));
    await db.transaction((tx) => CustomFieldsService.saveProductValues(tx, secondProduct, companyA, { [defs.get("number")!]: 12 }));
    const search = productsSearchParamsCache.parse({ sku: "SKU-" });
    const editable = await ProductsService.getAll(search, companyA);
    assert.deepEqual(editable.data.map(({ id }) => id).sort(), [product, secondProduct].sort());
    const storedByProduct = new Map(editable.data.map(({ id, customFieldValues }) => [
      id,
      Object.fromEntries(customFieldValues.map(({ id: definitionId, value }) => [definitionId, value])),
    ]));
    assert.deepEqual(storedByProduct.get(product), validValues);
    assert.deepEqual(storedByProduct.get(secondProduct), { [defs.get("number")!]: 12 });
    const readonly = await ProductsService.getAll(search, companyA, { includeCustomFieldValues: false });
    assert.deepEqual(readonly, {
      ...editable,
      data: editable.data.map((row) => ({ ...row, customFieldValues: [] })),
    });
    await db.transaction((tx) => CustomFieldsService.saveProductValues(tx, product, companyA, {}));
    await db.transaction((tx) => CustomFieldsService.saveProductValues(tx, product, companyA, { [defs.get("number")!]: undefined }));
    assert.equal((await first.query("select count(*)::int as count from product_custom_field_values where product_id=$1", [product])).rows[0].count, 4);
    assert.equal((await first.query("select number_value from product_custom_field_values where definition_id=$1", [defs.get("number")])).rows[0].number_value, 0);
    const numberId = defs.get("number")!;
    await db.transaction((tx) => CustomFieldsService.saveProductValues(tx, product, companyA, { [numberId.toUpperCase()]: 23 }));
    assert.equal((await CustomFieldsService.getProductValues(product, companyA)).find(({ id }) => id === numberId)?.value, 23);
    await assert.rejects(db.transaction((tx) => CustomFieldsService.saveProductValues(tx, product, companyA, {
      [numberId]: 12, [numberId.toUpperCase()]: 13,
    })), /un solo valor/);
    assert.equal((await CustomFieldsService.getProductValues(product, companyA)).find(({ id }) => id === numberId)?.value, 23);
    await assert.rejects(
      db.transaction((tx) => CustomFieldsService.saveProductValues(tx, foreignProduct, companyB, { [numberId]: 24 })),
      CustomFieldDefinitionsChangedError
    );
    await assert.rejects(db.transaction((tx) => CustomFieldsService.saveProductValues(tx, product, companyA, { [defs.get("number")!]: "not-a-number" })));
    await assert.rejects(CustomFieldsService.update(defs.get("text")!, { name: "text", type: "number" }, companyA));
    await assert.rejects(CustomFieldsService.delete(defs.get("text")!, companyA));
    assert.equal((await first.query("select field_type from product_custom_field_definitions where id=$1", [defs.get("text")])).rows[0].field_type, "text");
    assert.equal((await first.query("select count(*)::int as count from product_custom_field_values where definition_id=$1", [defs.get("text")])).rows[0].count, 1);
    await db.transaction((tx) => CustomFieldsService.saveProductValues(tx, product, companyA, { [defs.get("boolean")!]: null }));
    await db.transaction((tx) => CustomFieldsService.saveProductValues(tx, product, companyA, { [defs.get("boolean")!]: false }));
    assert.equal((await first.query("select boolean_value from product_custom_field_values where definition_id=$1", [defs.get("boolean")])).rows[0].boolean_value, false);
    await assert.rejects(first.query("insert into product_custom_field_values (company_id,product_id,definition_id,field_type,text_value) values ($1,$2,$3,'text','x')", [companyA, foreignProduct, defs.get("text")]));
    await assert.rejects(first.query("insert into product_custom_field_values (company_id,product_id,definition_id,field_type,number_value) values ($1,$2,$3,'number',0)", [companyA, product, defs.get("text")]));
    await assert.rejects(first.query("delete from product_custom_field_definitions where id=$1", [defs.get("text")]));

    const raceDefinition = randomUUID();
    await first.query("insert into product_custom_field_definitions (id,company_id,name,field_type) values ($1,$2,'race','text')", [raceDefinition, companyA]);
    await first.query("begin");
    await first.query("delete from product_custom_field_definitions where id=$1", [raceDefinition]);
    const outcome = db.transaction((tx) =>
      CustomFieldsService.saveProductValues(tx, product, companyA, { [raceDefinition]: "race" })
    ).then(() => undefined, (error: unknown) => error);
    const deadline = Date.now() + 5_000;
    let blocked = false;
    while (!blocked && Date.now() < deadline) {
      const waiting = await first.query<{ blocked: boolean }>(`
        select exists (
          select 1 from pg_stat_activity
          where datname = current_database() and pg_backend_pid() = any(pg_blocking_pids(pid))
        ) as blocked
      `);
      blocked = waiting.rows[0]!.blocked;
      if (!blocked) await wait(20);
    }
    await first.query("commit");
    const error = await outcome;
    assert.ok(blocked, "saveProductValues must wait for the definition being deleted");
    assert.ok(error instanceof CustomFieldDefinitionsChangedError);
    assert.equal((await first.query("select count(*)::int as count from product_custom_field_values where definition_id=$1", [raceDefinition])).rows[0].count, 0);
  } finally {
    try {
      if (fixturesCreated) {
        await first.query("rollback");
        await first.query("delete from product_custom_field_values where company_id = any($1::uuid[])", [[companyA, companyB]]);
        await first.query("delete from product_custom_field_definitions where company_id = any($1::uuid[])", [[companyA, companyB]]);
        await first.query("delete from companies where id = any($1::uuid[])", [[companyA, companyB]]);
      }
    } finally {
      await Promise.all([first.end(), appDb?.$client.end()]);
    }
  }
});
