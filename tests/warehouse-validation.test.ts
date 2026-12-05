import assert from "node:assert/strict";
import test from "node:test";

import { createWarehouseSchema, updateWarehouseSchema } from "../src/models/warehouses/schemas";

test("el alta y la edición de almacenes rechazan nombres compuestos por espacios", () => {
  for (const schema of [createWarehouseSchema, updateWarehouseSchema]) {
    const result = schema.safeParse({ name: "   \t", isActive: true });
    assert.equal(result.success, false);
    assert.deepEqual(result.error?.issues[0]?.path, ["name"]);
  }
});

test("la edición normaliza la ubicación y distingue datos omitidos de borrados", () => {
  assert.deepEqual(updateWarehouseSchema.parse({
    name: "  Depósito  ",
    address: "  Av. Lima 100  ",
    district: "   ",
    province: null,
    isActive: true,
  }), {
    name: "Depósito",
    address: "Av. Lima 100",
    district: null,
    province: null,
    isActive: true,
  });
});
