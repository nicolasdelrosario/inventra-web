import assert from "node:assert/strict";
import test from "node:test";

import { createProductOptionSchema, updateProductOptionSchema } from "../src/models/product-options/schemas";

test("opciones rechazan nombres vacíos y valores repetidos después de recortar espacios", () => {
  assert.deepEqual(createProductOptionSchema.parse({ name: " Talla ", values: [" S ", "s"] }), {
    name: "Talla", values: ["S", "s"],
  });
  for (const schema of [createProductOptionSchema, updateProductOptionSchema]) {
    assert.equal(schema.safeParse({ name: " \t ", values: ["M"] }).success, false);
    assert.equal(schema.safeParse({ name: "Talla", values: ["M", " M "] }).success, false);
  }
});

test("solo la edición puede enviar un valor vacío para conservarlo", () => {
  const input = { name: "Talla", values: [" ", "M"] };
  assert.equal(createProductOptionSchema.safeParse(input).success, false);
  assert.deepEqual(updateProductOptionSchema.parse(input), { name: "Talla", values: ["", "M"] });
  assert.equal(updateProductOptionSchema.safeParse({ name: "Talla", values: ["", " "] }).success, false);
});
