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
    key: "color-0,talla-0",
    name: "Color 0 / Talla 0",
    sku: "SKU-COLOR-0-TALLA-0",
    optionValueIds: ["Color-0", "Talla-0"],
  });
  assert.deepEqual(preview.variants.at(-1)?.optionValueIds, ["Color-9", "Talla-9"]);
  assert.deepEqual(buildVariantPreview([option("Color", 101)], "SKU"), {
    variants: [], existingCount: 0, exceedsLimit: true, needsValues: false, omittedEmptyValues: false,
  });
  assert.deepEqual(buildVariantPreview(Array.from({ length: 8 }, () => option("Valor", 10)), "SKU"), {
    variants: [], existingCount: 0, exceedsLimit: true, needsValues: false, omittedEmptyValues: false,
  });
  assert.deepEqual(buildVariantPreview([option("Vacía", 0)], "SKU"), {
    variants: [], existingCount: 0, exceedsLimit: false, needsValues: true, omittedEmptyValues: false,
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
    variants: [], existingCount: 0, exceedsLimit: false, needsValues: true, omittedEmptyValues: true,
  });
});

test("existing combinations match by complete value sets and count once", () => {
  const options = [option("Color", 2), option("Talla", 2)];
  const preview = buildVariantPreview(options, "SKU", [
    ["Talla-0", "Color-1"], ["COLOR-1", "TALLA-0"], ["Color-0"], ["Talla-1", "retired"], ["Color-0", "Color-1"],
  ]);
  assert.equal(preview.existingCount, 1);
  assert.deepEqual(preview.variants.map(({ key }) => key), ["color-0,talla-0", "color-0,talla-1", "color-1,talla-1"]);
});

test("only missing combinations count toward the preview limit", () => {
  const options = [option("Color", 102)];
  const existing = [["Color-0"], ["Color-1"]];
  assert.equal(buildVariantPreview(options, "SKU", existing.slice(0, 1)).exceedsLimit, true);
  const preview = buildVariantPreview(options, "SKU", existing);
  assert.equal(preview.exceedsLimit, false);
  assert.equal(preview.existingCount, 2);
  assert.equal(preview.variants.length, 100);
  assert.equal(preview.variants[0]?.name, "Color 2");
  const complete = buildVariantPreview(options, "SKU", options[0]!.values.map(({ id }) => [id]));
  assert.equal(complete.existingCount, 102);
  assert.deepEqual(complete.variants, []);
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
