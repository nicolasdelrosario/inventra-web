import assert from "node:assert/strict";
import test from "node:test";

import {
  createProductVariantSchema,
  updateProductVariantSchema,
} from "../src/models/product-variants/schemas";
import { createProductSchema, updateProductSchema } from "../src/models/products/schemas";

const product = {
  name: "Producto",
  sku: "SKU-1",
  hasVariants: false,
  hasLots: false,
  minStock: 0,
  maxStock: 1,
  costPriceCents: 1,
  salePriceCents: 1,
  isActive: true,
};

const variant = {
  sku: "SKU-1",
  name: "Variante",
  costPriceCents: 1,
  salePriceCents: 1,
  isActive: true,
  optionValueIds: [],
};

test("product price and stock schemas enforce PostgreSQL integer bounds", () => {
  for (const schema of [createProductSchema, updateProductSchema]) {
    assert.equal(schema.safeParse({ ...product, costPriceCents: 2_147_483_647 }).success, true);
    assert.equal(schema.safeParse({ ...product, costPriceCents: 1.5 }).success, false);
    assert.equal(schema.safeParse({ ...product, salePriceCents: 2_147_483_648 }).success, false);
    assert.equal(schema.safeParse({ ...product, minStock: -1 }).success, false);
    assert.equal(schema.safeParse({ ...product, minStock: 0.5 }).success, false);
    assert.equal(schema.safeParse({ ...product, maxStock: 2_147_483_648 }).success, false);
  }
});

test("variant prices are positive integer cents within PostgreSQL integer bounds", () => {
  for (const schema of [createProductVariantSchema, updateProductVariantSchema]) {
    assert.equal(schema.safeParse({ ...variant, salePriceCents: 2_147_483_647 }).success, true);
    assert.equal(schema.safeParse({ ...variant, costPriceCents: 1.5 }).success, false);
    assert.equal(schema.safeParse({ ...variant, salePriceCents: -1 }).success, false);
    assert.equal(schema.safeParse({ ...variant, salePriceCents: 2_147_483_648 }).success, false);
  }
});
