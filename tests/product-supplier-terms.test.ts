import assert from "node:assert/strict";
import test from "node:test";

import {
  createProductSupplierSchema,
  productSupplierFormSchema,
  updateProductSupplierSchema,
} from "@/models/product-suppliers/schemas";

const supplierId = "2f4faa29-6f86-40d4-81a2-7c09dd7c6df3";

test("el alta y la edición validan los enteros que se pueden guardar", () => {
  for (const schema of [createProductSupplierSchema, updateProductSupplierSchema]) {
    assert.equal(schema.safeParse({ supplierId, lastPriceCents: 1.25 }).success, false);
    for (const value of [-1, 2_147_483_648]) {
      const result = schema.safeParse({ supplierId, lastPriceCents: value, leadTimeDays: value });
      assert.deepEqual(result.error?.issues.map(({ path }) => path[0]).sort(), ["lastPriceCents", "leadTimeDays"]);
    }
    assert.deepEqual(schema.parse({ supplierId, lastPriceCents: 2_147_483_647, leadTimeDays: 0 }), {
      supplierId, lastPriceCents: 2_147_483_647, leadTimeDays: 0,
    });
    assert.deepEqual(schema.parse({ supplierId, lastPriceCents: null, leadTimeDays: null }), {
      supplierId, lastPriceCents: null, leadTimeDays: null,
    });
    assert.deepEqual(schema.parse({ supplierId }), { supplierId });
  }
});

test("la hoja convierte los soles a céntimos y distingue cero de un campo vacío", () => {
  const fields = { supplierId, leadTimeDays: " 0 ", supplierSku: " SKU-001 " };
  for (const [lastPrice, expected] of [
    [" 12,45 ", 1245], ["12.45", 1245], ["0", 0], [" ", null], ["21474836.47", 2_147_483_647],
  ] as const) {
    assert.deepEqual(productSupplierFormSchema.parse({ ...fields, lastPrice }), {
      supplierId, supplierSku: "SKU-001", leadTimeDays: 0, lastPriceCents: expected,
    });
  }
  assert.deepEqual(productSupplierFormSchema.parse({ supplierId, leadTimeDays: "", lastPrice: "" }), {
    supplierId, leadTimeDays: null, lastPriceCents: null,
  });
});

test("la edición admite condiciones sin reenviar el proveedor", () => {
  assert.deepEqual(updateProductSupplierSchema.parse({ supplierSku: null, leadTimeDays: 0 }), {
    supplierSku: null,
    leadTimeDays: 0,
  });
  assert.equal(createProductSupplierSchema.safeParse({ leadTimeDays: 0 }).success, false);
  assert.equal(updateProductSupplierSchema.safeParse({}).success, false);
});

test("la hoja rechaza un formato inválido o un importe fuera del rango", () => {
  for (const lastPrice of ["12.345", "-1", "1e2", "21474836.48", "9".repeat(400)]) {
    const result = productSupplierFormSchema.safeParse({ supplierId, leadTimeDays: "1.5", lastPrice });
    assert.deepEqual(result.error?.issues.map(({ path }) => path[0]).sort(), ["lastPrice", "leadTimeDays"]);
  }
});
