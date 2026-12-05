import assert from "node:assert/strict";
import test from "node:test";

import { createSupplierSchema, updateSupplierSchema } from "@/models/suppliers/schemas";

const supplier = { name: "Comercial Norte", isActive: true };

test("el alta y la edición rechazan nombres que solo contienen espacios", () => {
  for (const schema of [createSupplierSchema, updateSupplierSchema]) {
    const result = schema.safeParse({ ...supplier, name: " \t " });
    assert.equal(result.success, false);
    assert.deepEqual(result.error?.issues[0]?.path, ["name"]);
  }
});

test("los datos opcionales se validan después de recortar los espacios", () => {
  for (const schema of [createSupplierSchema, updateSupplierSchema]) {
    assert.deepEqual(schema.parse({
      name: "  Comercial Norte  ",
      contact: "   ",
      ruc: "  20123456789  ",
      email: "  ventas@example.invalid  ",
      phone: "  012345678  ",
      address: "",
      notes: "  Entregar\nen almacén  ",
      isActive: true,
    }), {
      ...supplier,
      contact: null,
      ruc: "20123456789",
      email: "ventas@example.invalid",
      phone: "012345678",
      address: null,
      notes: "Entregar\nen almacén",
    });

    const invalid = schema.safeParse({ ...supplier, ruc: "123", email: "ventas", phone: "+51 123" });
    assert.equal(invalid.success, false);
    assert.deepEqual(invalid.error?.issues.map(({ path }) => path[0]).sort(), ["email", "phone", "ruc"]);
  }
});

test("la edición distingue datos omitidos de datos opcionales borrados", () => {
  assert.deepEqual(updateSupplierSchema.parse(supplier), supplier);
  assert.deepEqual(updateSupplierSchema.parse({
    ...supplier, ruc: "  ", email: "", phone: null,
  }), { ...supplier, ruc: null, email: null, phone: null });
});
