import assert from "node:assert/strict";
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
