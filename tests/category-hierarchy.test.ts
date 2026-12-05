import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";

import { and, eq } from "drizzle-orm";

import { createCategorySchema, updateCategorySchema } from "../src/models/categories/schemas";
import { prepareTestSchema } from "./helpers/postgres-schema";

test("la categoría rechaza nombres vacíos y conserva las relaciones omitidas", () => {
  assert.equal(createCategorySchema.safeParse({ name: "  ", isActive: true }).success, false);
  assert.deepEqual(updateCategorySchema.parse({
    name: "  Bebidas  ", description: "   ", isActive: true,
  }), { name: "Bebidas", description: null, isActive: true });
});

const databaseUrl = process.env.TEST_DATABASE_URL;

test("la jerarquía resiste ciclos simultáneos, conserva etiquetas y aísla empresas", {
  skip: !databaseUrl && "Set TEST_DATABASE_URL to a disposable loopback tenant_test PostgreSQL database",
}, async () => {
  const target = new URL(databaseUrl!);
  assert.ok(["127.0.0.1", "localhost", "::1"].includes(target.hostname));
  assert.equal(target.pathname, "/tenant_test");
  assert.equal(process.env.INTEGRATION_ALLOW_SCHEMA_RESET, "1");
  Object.assign(process.env, {
    NODE_ENV: "test",
    DATABASE_URL: databaseUrl,
    JWT_SECRET: "category-hierarchy-test-secret",
    COOKIE_SECURE: "false",
    NEXT_PUBLIC_API_URL: "http://localhost:3000",
  });
  const { Client } = await import("pg");
  const client = new Client({ connectionString: databaseUrl });
  await client.connect();
  let closeDb: (() => Promise<void>) | undefined;
  try {
    await prepareTestSchema(client, databaseUrl!, ["categories", "taggings"]);
    const [{ db }, schema, { CategoriesService }] = await Promise.all([
      import("../src/server/db"),
      import("../src/server/db/schema"),
      import("../src/models/categories/mvc/service"),
    ]);
    closeDb = () => db.$client.end();
    const marker = randomUUID();
    const [company, other] = await db.insert(schema.companies).values([
      { name: `Jerarquía ${marker}`, country: "PE" },
      { name: `Otra empresa ${marker}`, country: "PE" },
    ]).returning();
    assert.ok(company && other);
    const input = (name: string, parentId?: string | null) => ({ name, isActive: true, parentId });
    const create = (name: string, parentId?: string | null) => CategoriesService.create(input(name, parentId), company.id);

    const foreign = await CategoriesService.create(input("Ajena"), other.id);
    const [tag] = await db.insert(schema.tags).values({
      companyId: company.id, name: "Temporal", color: "#2563eb",
    }).returning();
    assert.ok(tag);
    const root = await CategoriesService.create({ ...input("Raíz"), tagIds: [tag.id] }, company.id);
    const child = await create("Hija", root.id);
    const grandchild = await create("Nieta", child.id);
    const available = await create("Padre válido");
    await CategoriesService.update(child.id, { name: child.name, isActive: false }, company.id);

    const options = await CategoriesService.getParentOptions(company.id, root.id.toUpperCase());
    assert.deepEqual(options, [{ id: available.id, name: available.name }]);
    for (const parentId of [root.id.toUpperCase(), grandchild.id]) {
      await assert.rejects(
        CategoriesService.update(root.id, { ...input(root.name, parentId), tagIds: [] }, company.id),
        /ni una de sus subcategorías/
      );
    }
    await assert.rejects(create("Padre inactivo", child.id), /categoría padre activa/);
    await assert.rejects(create("Referencia cruzada", foreign.id), /Referencia no encontrada/);
    await assert.rejects(
      CategoriesService.update(root.id, input(root.name, foreign.id), company.id),
      /Referencia no encontrada/
    );
    const unchangedParent = await CategoriesService.update(
      grandchild.id, input("Nieta editada", child.id.toUpperCase()), company.id
    );
    assert.equal(unchangedParent.parentId, child.id);

    const updated = await CategoriesService.update(root.id, input("Raíz editada", available.id), company.id);
    assert.equal(updated.parentId, available.id);
    const tagsForRoot = () => db.select({ tagId: schema.taggings.tagId }).from(schema.taggings)
      .where(and(eq(schema.taggings.entityId, root.id), eq(schema.taggings.companyId, company.id)));
    assert.deepEqual(await tagsForRoot(), [{ tagId: tag.id }]);
    assert.equal(
      (await CategoriesService.update(root.id, input("Raíz sin cambios de padre"), company.id)).parentId,
      available.id
    );
    assert.equal(
      (await CategoriesService.update(root.id, { ...input("Raíz reparada", null), tagIds: null }, company.id)).parentId,
      null
    );
    assert.deepEqual(await tagsForRoot(), []);

    const first = await create("Primera");
    const second = await create("Segunda");
    const simultaneous = await Promise.allSettled([
      CategoriesService.update(first.id, input(first.name, second.id), company.id),
      CategoriesService.update(second.id, input(second.name, first.id), company.id),
    ]);
    const rejected = simultaneous.find((result) => result.status === "rejected");
    assert.equal(simultaneous.filter((result) => result.status === "fulfilled").length, 1);
    assert.match(rejected?.reason?.message ?? "", /ni una de sus subcategorías/);

    const legacy = await create("Antigua");
    const legacyChild = await create("Hija antigua", legacy.id);
    await db.update(schema.categories).set({ parentId: legacyChild.id }).where(eq(schema.categories.id, legacy.id));
    const before = new Set((await CategoriesService.getParentOptions(company.id)).map(({ id }) => id));
    assert.ok(!before.has(legacy.id) && !before.has(legacyChild.id));
    await assert.rejects(create("Ancestro cíclico", legacy.id), /no tiene una jerarquía válida/);
    await CategoriesService.update(legacy.id, input(legacy.name, null), company.id);
    const after = new Set((await CategoriesService.getParentOptions(company.id)).map(({ id }) => id));
    assert.ok(after.has(legacy.id) && after.has(legacyChild.id));
  } finally {
    await closeDb?.();
    await client.end();
  }
});
