import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import type { ReactElement } from "react";

import {
  parseProductCustomFieldNumberDraft,
  ProductCustomFields,
} from "../src/models/custom-fields/components/product-custom-fields";

test("number drafts preserve invalid and incremental text without producing NaN", () => {
  for (const draft of ["-", "abc", "1e"]) {
    assert.equal(parseProductCustomFieldNumberDraft(draft), draft);
  }
  assert.equal(parseProductCustomFieldNumberDraft(""), undefined);
  assert.equal(parseProductCustomFieldNumberDraft("0"), 0);
  assert.equal(parseProductCustomFieldNumberDraft("-1.25"), -1.25);
  assert.equal(parseProductCustomFieldNumberDraft("1."), 1);
  assert.equal(parseProductCustomFieldNumberDraft("1e999"), "1e999");
});

test("number draft component identity changes on product roundtrip and form reset", () => {
  const keys = ["product-a", "product-b", "product-a", "product-a:reset-2"];
  const innerKeys = keys.map((resetKey) =>
    (ProductCustomFields({
      resetKey,
      definitions: [],
      values: {},
      onChange: () => {},
    }) as ReactElement).key
  );

  assert.deepEqual(innerKeys, keys);
});

test("definition management is outside the product submit form and uses its own permission", async () => {
  const source = await readFile("src/models/products/components/product-form.tsx", "utf8");
  const productFormEnd = source.indexOf("</form>");

  assert.ok(productFormEnd > 0);
  assert.doesNotMatch(source.slice(0, productFormEnd), /<CustomFieldDefinitions/);
  assert.match(
    source.slice(productFormEnd),
    /can\(Permission\.MANAGE_CUSTOM_FIELDS\) && \(\s*<CustomFieldDefinitions\b/
  );
});
