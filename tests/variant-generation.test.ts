import assert from "node:assert/strict";
import test from "node:test";

import { bulkCreateProductVariantsSchema } from "../src/models/product-variants/schemas";
import { buildVariantPreview } from "../src/models/product-variants/variant-generation";

function option(name: string, count: number) {
  return {
    values: Array.from({ length: count }, (_, index) => ({
      id: `${name}-${index}`,
      value: `${name} ${index}`,
    })),
  };
}

test("variant previews keep the option order and stop above 100 combinations", () => {
  const preview = buildVariantPreview([option("Color", 10), option("Talla", 10)], "SKU");
  assert.equal(preview.exceedsLimit, false);
  assert.equal(preview.variants.length, 100);
  assert.deepEqual(preview.variants[0], {
    name: "Color 0 / Talla 0",
    sku: "SKU-COLOR-0-TALLA-0",
    optionValueIds: ["Color-0", "Talla-0"],
  });
  assert.deepEqual(preview.variants.at(-1)?.optionValueIds, ["Color-9", "Talla-9"]);
  assert.deepEqual(buildVariantPreview([option("Color", 101)], "SKU"), {
    variants: [], exceedsLimit: true, needsValues: false, omittedEmptyValues: false,
  });
  assert.deepEqual(buildVariantPreview(Array.from({ length: 8 }, () => option("Valor", 10)), "SKU"), {
    variants: [], exceedsLimit: true, needsValues: false, omittedEmptyValues: false,
  });
  assert.deepEqual(buildVariantPreview([option("Vacía", 0)], "SKU"), {
    variants: [], exceedsLimit: false, needsValues: true, omittedEmptyValues: false,
  });
});

test("variant previews count only usable values and require a value for each option", () => {
  const incomplete = { values: [{ id: "blank", value: "  " }] };
  const valid = option("Talla", 100);
  const mixed = buildVariantPreview([{ values: [...incomplete.values, ...valid.values] }], "SKU");
  assert.equal(mixed.omittedEmptyValues, true);
  assert.equal(mixed.exceedsLimit, false);
  assert.equal(mixed.variants.length, 100);
  assert.ok(mixed.variants.every(({ optionValueIds }) => !optionValueIds.includes("blank")));
  assert.deepEqual(buildVariantPreview([incomplete, valid], "SKU"), {
    variants: [], exceedsLimit: false, needsValues: true, omittedEmptyValues: true,
  });
});

test("the variant generation request accepts one through 100 variants", () => {
  const variants = Array.from({ length: 101 }, (_, index) => ({
    name: `Variante ${index}`, sku: `SKU-${index}`, optionValueIds: [],
    costPriceCents: 100, salePriceCents: 150, isActive: true,
  }));

  for (const count of [0, 1, 100, 101]) {
    const result = bulkCreateProductVariantsSchema.safeParse({ variants: variants.slice(0, count) });
    assert.equal(result.success, count >= 1 && count <= 100, String(count));
  }
});
