import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";

import { eq } from "drizzle-orm";

import { createUnitOfMeasureSchema, updateUnitOfMeasureSchema } from "../src/models/units-of-measure/schemas";
import { prepareTestSchema } from "./helpers/postgres-schema";

test("las unidades recortan el nombre y la abreviación antes de validarlos", () => {
  assert.equal(createUnitOfMeasureSchema.safeParse({
    name: "  ", symbol: "kg", isActive: true,
  }).success, false);
  assert.equal(updateUnitOfMeasureSchema.safeParse({
    name: "Kilogramo", symbol: "  ", isActive: true,
  }).success, false);
  assert.deepEqual(updateUnitOfMeasureSchema.parse({
    name: "  Kilogramo  ", symbol: " kg ", isActive: true,
  }), { name: "Kilogramo", symbol: "kg", isActive: true });
});

const databaseUrl = process.env.TEST_DATABASE_URL;

test("la baja de unidades conserva las referencias y se coordina con nuevas asignaciones", {
  skip: !databaseUrl && "Set TEST_DATABASE_URL to a disposable loopback tenant_test PostgreSQL database",
}, async () => {
  const target = new URL(databaseUrl!);
  assert.ok(["127.0.0.1", "localhost", "::1"].includes(target.hostname));
  assert.equal(target.pathname, "/tenant_test");
  assert.equal(process.env.INTEGRATION_ALLOW_SCHEMA_RESET, "1");
  Object.assign(process.env, {
    NODE_ENV: "test",
    DATABASE_URL: databaseUrl,
    JWT_SECRET: "unit-assignment-test-secret",
    NEXT_PUBLIC_API_URL: "http://localhost:3000",
  });
  const { Client } = await import("pg");
  const client = new Client({ connectionString: databaseUrl });
  await client.connect();
  let closeDb: (() => Promise<void>) | undefined;
  try {
    await prepareTestSchema(client, databaseUrl!, ["units_of_measure", "products", "audit_events"]);
    const [{ db }, schema, { UnitsOfMeasureService }, { ProductsService }] = await Promise.all([
      import("../src/server/db"),
      import("../src/server/db/schema"),
      import("../src/models/units-of-measure/mvc/service"),
      import("../src/models/products/mvc/service"),
    ]);
    closeDb = () => db.$client.end();
    const marker = randomUUID();
    const [company, other] = await db.insert(schema.companies).values([
      { name: `Unidades ${marker}`, country: "PE" },
      { name: `Otra empresa ${marker}`, country: "PE" },
    ]).returning();
    const [actor] = await db.insert(schema.users).values({
      name: "Prueba", paternalLastName: "Unidad", maternalLastName: "Inventra",
      email: `units-${marker}@example.test`, password: "unused-test-password",
    }).returning();
    assert.ok(company && other && actor);
    const unit = (name: string, symbol: string) => ({ name, symbol, isActive: true });
    const used = await UnitsOfMeasureService.create(unit("Pieza", "p"), company.id);
    const spare = await UnitsOfMeasureService.create(unit("Caja", "cj"), company.id);
    const foreign = await UnitsOfMeasureService.create(unit("Caja", "cj"), other.id);
    await assert.rejects(UnitsOfMeasureService.create(unit("Pieza", "pz"), company.id), /con ese nombre/);
    await assert.rejects(UnitsOfMeasureService.update(spare.id, unit("Paquete", "p"), company.id), /con esa abreviación/);

    const product = (sku: string, unitOfMeasureId?: string | null) => ({
      name: sku, sku, unitOfMeasureId, isActive: false, hasVariants: false, hasLots: false,
      minStock: 0, maxStock: 0, costPriceCents: 100, salePriceCents: 150,
    });
    const assigned = await ProductsService.create(product("CON-UNIDAD", used.id), company.id, actor.id);
    const unassigned = await ProductsService.create(product("SIN-UNIDAD"), company.id, actor.id);
    await assert.rejects(UnitsOfMeasureService.delete(used.id, company.id), /asignada a productos/);
    await assert.rejects(UnitsOfMeasureService.deleteMany([spare.id, used.id], company.id), /asignada a productos/);
    await assert.rejects(UnitsOfMeasureService.deleteMany([spare.id, foreign.id], company.id), /no están disponibles/);
    assert.equal((await UnitsOfMeasureService.get(company.id)).length, 2);
    await assert.rejects(
      ProductsService.update(unassigned.id, product(unassigned.sku, foreign.id), company.id, actor.id),
      /Referencia no encontrada/
    );

    await UnitsOfMeasureService.update(used.id, { ...unit(used.name, used.symbol), isActive: false }, company.id);
    assert.deepEqual((await UnitsOfMeasureService.get(company.id)).map(({ id }) => id), [spare.id]);
    await assert.rejects(
      ProductsService.create(product("ASIGNACION-INACTIVA", used.id), company.id, actor.id),
      /unidad de medida activa/
    );
    await assert.rejects(
      ProductsService.update(unassigned.id, product(unassigned.sku, used.id), company.id, actor.id),
      /unidad de medida activa/
    );
    const preserved = await ProductsService.update(
      assigned.id, { ...product(assigned.sku, used.id.toUpperCase()), name: "Pieza histórica" }, company.id, actor.id
    );
    assert.equal(preserved.unitOfMeasureId, used.id);
    const removedAssignment = await ProductsService.update(
      assigned.id, product(assigned.sku, null), company.id, actor.id
    );
    assert.equal(removedAssignment.unitOfMeasureId, null);
    assert.equal((await UnitsOfMeasureService.delete(used.id, company.id)).id, used.id);

    const concurrent = await Promise.allSettled([
      ProductsService.update(unassigned.id, product(unassigned.sku, spare.id), company.id, actor.id),
      UnitsOfMeasureService.delete(spare.id, company.id),
    ]);
    assert.equal(concurrent.filter((result) => result.status === "fulfilled").length, 1);
    const [stored] = await db.select({ unitOfMeasureId: schema.products.unitOfMeasureId })
      .from(schema.products).where(eq(schema.products.id, unassigned.id));
    assert.equal(stored?.unitOfMeasureId, concurrent[0].status === "fulfilled" ? spare.id : null);

    const historical = await UnitsOfMeasureService.create(unit("Histórica", "hist"), company.id);
    await db.insert(schema.products).values({
      companyId: other.id, sku: "REFERENCIA-HISTORICA", name: "Referencia histórica", unitOfMeasureId: historical.id,
    });
    await assert.rejects(UnitsOfMeasureService.delete(historical.id, company.id), /asignada a productos/);
    const [crossTenant] = await db.select({ companyId: schema.products.companyId }).from(schema.products)
      .where(eq(schema.products.unitOfMeasureId, historical.id));
    assert.equal(crossTenant?.companyId, other.id);
  } finally {
    await closeDb?.();
    await client.end();
  }
});
