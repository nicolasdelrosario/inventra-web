import assert from "node:assert/strict";
import test from "node:test";

import {
  createProductVariantSchema,
  productVariantFormSchema,
  updateProductVariantSchema,
} from "../src/models/product-variants/schemas";
import {
  createProductSchema,
  productFormSchema,
  updateProductSchema,
} from "../src/models/products/schemas";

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

test("product thresholds allow an unset maximum and reject an inverted configured range", () => {
  for (const [schema, fields] of [
    [createProductSchema, product],
    [updateProductSchema, product],
    [productFormSchema, { ...product, costPrice: "1.00", salePrice: "2.00" }],
  ] as const) {
    assert.equal(schema.parse({ ...fields, minStock: 5, maxStock: 0 }).maxStock, 0);
    assert.equal(schema.parse({ ...fields, minStock: 5, maxStock: 5 }).maxStock, 5);

    const result = schema.safeParse({ ...fields, minStock: 5, maxStock: 4 });
    assert.equal(result.success, false);
    assert.deepEqual(result.error.issues[0]?.path, ["maxStock"]);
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

test("catalog forms convert decimal soles to integer cents at the supported limits", () => {
  for (const [schema, fields] of [
    [productFormSchema, product],
    [productVariantFormSchema, variant],
  ] as const) {
    const payload = schema.parse({ ...fields, costPrice: " 12,50 ", salePrice: ".01" });
    assert.equal(payload.costPriceCents, 1250);
    assert.equal(payload.salePriceCents, 1);
    assert.equal("costPrice" in payload, false);

    const max = schema.parse({ ...fields, costPrice: "21474836.47", salePrice: "12.50" });
    assert.equal(max.costPriceCents, 2_147_483_647);
    assert.equal(max.salePriceCents, 1250);

    for (const costPrice of ["12,501", "1e2", "", "0", "-1.20", "21474836.48"]) {
      const result = schema.safeParse({ ...fields, costPrice, salePrice: "1.25" });
      assert.equal(result.success, false, costPrice);
      assert.equal(result.error.issues[0]?.path[0], "costPrice");
    }
  }
});

test("catalog requires nonblank names and SKUs and permits explicitly clearing a barcode", () => {
  for (const schema of [createProductSchema, updateProductSchema]) {
    assert.equal(schema.safeParse({ ...product, name: "   " }).success, false);
    assert.equal(schema.safeParse({ ...product, sku: "   " }).success, false);
    assert.equal(schema.parse({ ...product, barcode: "   " }).barcode, null);
    assert.equal(schema.parse({ ...product, barcode: "  00123  " }).barcode, "00123");
    assert.equal("barcode" in schema.parse(product), false);
  }

  for (const schema of [createProductVariantSchema, updateProductVariantSchema]) {
    assert.equal(schema.safeParse({ ...variant, name: "   " }).success, false);
    assert.equal(schema.safeParse({ ...variant, sku: "   " }).success, false);
  }
});
