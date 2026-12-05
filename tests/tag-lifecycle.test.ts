import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";

import { eq } from "drizzle-orm";

import { createTagSchema, updateTagSchema } from "../src/models/tags/schemas";
import { prepareTestSchema } from "./helpers/postgres-schema";

test("las nuevas etiquetas requieren nombre y un color de la paleta", () => {
  assert.equal(createTagSchema.safeParse({ name: "  ", color: "green", isActive: true }).success, false);
  assert.equal(createTagSchema.safeParse({ name: "Frío", color: "#00ff00", isActive: true }).success, false);
  assert.deepEqual(createTagSchema.parse({ name: " Frío ", color: " green ", isActive: true }), {
    name: "Frío", color: "green", isActive: true,
  });
  assert.equal(updateTagSchema.safeParse({ name: "  ", color: "green", isActive: true }).success, false);
});

const databaseUrl = process.env.TEST_DATABASE_URL;
test("las etiquetas conservan las asignaciones y la baja se coordina con el catálogo", {
  skip: !databaseUrl && "Set TEST_DATABASE_URL to a disposable loopback tenant_test PostgreSQL database",
}, async () => {
  const target = new URL(databaseUrl!);
  assert.ok(["127.0.0.1", "localhost", "::1"].includes(target.hostname));
  assert.equal(target.pathname, "/tenant_test");
  assert.equal(process.env.INTEGRATION_ALLOW_SCHEMA_RESET, "1");
  Object.assign(process.env, {
    NODE_ENV: "test",
    DATABASE_URL: databaseUrl,
    JWT_SECRET: "tag-lifecycle-test-secret",
    COOKIE_SECURE: "false",
    NEXT_PUBLIC_API_URL: "http://localhost:3000",
  });
  const { Client } = await import("pg");
  const client = new Client({ connectionString: databaseUrl });
  await client.connect();
  let closeDb: (() => Promise<void>) | undefined;
  try {
    await prepareTestSchema(client, databaseUrl!, ["tags", "taggings", "products", "categories"]);
    const [{ db }, schema, { TagsService }, { ProductsService }, { CategoriesService }, { TagEntityType }] =
      await Promise.all([
        import("../src/server/db"),
        import("../src/server/db/schema"),
        import("../src/models/tags/mvc/service"),
        import("../src/models/products/mvc/service"),
        import("../src/models/categories/mvc/service"),
        import("../src/core/constants"),
      ]);
    closeDb = () => db.$client.end();
    const marker = randomUUID();
    const [company, other] = await db.insert(schema.companies).values([
      { name: `Etiquetas ${marker}`, country: "PE" },
      { name: `Etiquetas ajenas ${marker}`, country: "PE" },
    ]).returning();
    const [user] = await db.insert(schema.users).values({
      name: "Operador", paternalLastName: "Prueba", maternalLastName: "Etiquetas",
      email: `tags-${marker}@example.test`, password: "test-fixture",
    }).returning();
    assert.ok(company && other && user);
    const companyId = company.id;
    const createTag = (name: string, tenant = companyId) =>
      TagsService.create({ name, color: "blue", isActive: true }, tenant);
    const used = await createTag("Asignada");
    const spare = await createTag("Libre");
    const foreign = await createTag("Ajena", other.id);
    await assert.rejects(createTag("Asignada"), /Ya existe una etiqueta/);
    const [legacy] = await db.insert(schema.tags).values({
      companyId, name: "Anterior", color: "#ffffff",
    }).returning();
    assert.ok(legacy);
    const legacyInput = updateTagSchema.parse(legacy);
    assert.equal((await TagsService.update(legacy.id, { ...legacyInput, name: "Anterior editada" }, companyId)).color, "#ffffff");
    await assert.rejects(TagsService.update(legacy.id, { ...legacyInput, color: "#000000" }, companyId), /color de la paleta/);

    const details = {
      name: "Producto", sku: marker, hasVariants: false, hasLots: false,
      costPriceCents: 100, salePriceCents: 200, minStock: 0, maxStock: 0, isActive: true,
    };
    const categoryDetails = { name: "Categoría", isActive: true };
    const product = await ProductsService.create({ ...details, tagIds: [used.id] }, companyId, user.id);
    const category = await CategoriesService.create({ ...categoryDetails, tagIds: [used.id] }, companyId);
    const links = () => db.select().from(schema.taggings).where(eq(schema.taggings.tagId, used.id)).orderBy(schema.taggings.id);
    const initialLinks = await links();
    assert.equal(initialLinks.length, 2);

    await TagsService.update(used.id, { ...updateTagSchema.parse(used), isActive: false }, companyId);
    await ProductsService.update(product.id, { ...details, description: "Sin cambiar etiquetas" }, companyId, user.id);
    await CategoriesService.update(category.id, { ...categoryDetails, tagIds: [used.id.toUpperCase()] }, companyId);
    assert.deepEqual(await links(), initialLinks);
    assert.deepEqual((await ProductsService.getById(product.id, companyId)).tags.map(({ isActive }) => isActive), [false]);
    await assert.rejects(ProductsService.create({
      ...details, sku: "no-" + marker, tagIds: [used.id],
    }, companyId, user.id), /está inactiva/);
    await assert.rejects(CategoriesService.create({
      ...categoryDetails, name: "No creada", tagIds: [used.id],
    }, companyId), /está inactiva/);
    await assert.rejects(CategoriesService.update(category.id, {
      ...categoryDetails, tagIds: [foreign.id],
    }, companyId), /Referencia no encontrada/);
    await assert.rejects(TagsService.deleteMany([used.id, spare.id], companyId), /etiqueta asignada/);
    await assert.rejects(TagsService.deleteMany([spare.id, foreign.id], companyId), /no están disponibles/);
    assert.deepEqual(await links(), initialLinks);
    assert.equal((await db.select().from(schema.tags).where(eq(schema.tags.id, spare.id))).length, 1);

    await ProductsService.update(product.id, { ...details, tagIds: null }, companyId, user.id);
    await CategoriesService.update(category.id, { ...categoryDetails, tagIds: [] }, companyId);
    assert.deepEqual(await links(), []);
    await db.insert(schema.taggings).values({
      tagId: used.id, companyId, entityId: randomUUID(), entityType: TagEntityType.CATEGORY,
    });
    assert.equal((await TagsService.deleteMany([spare.id, used.id], companyId)).length, 2);

    const racing = await createTag("Simultánea");
    const [assignment, removal] = await Promise.allSettled([
      ProductsService.update(product.id, { ...details, tagIds: [racing.id] }, companyId, user.id),
      TagsService.delete(racing.id, companyId),
    ]);
    assert.notEqual(assignment.status, removal.status);
    assert.deepEqual((await ProductsService.getById(product.id, companyId)).tags.map(({ id }) => id),
      assignment.status === "fulfilled" ? [racing.id] : []);
  } finally {
    await closeDb?.();
    await client.end();
  }
});
