import assert from "node:assert/strict";
import test from "node:test";

import { getFiltersStateParser } from "../src/lib/parsers";
import { canonicalTagFilterUrl } from "../src/lib/tag-filter-params";

test("legacy tag URLs redirect to the canonical filter preserving other parameters", () => {
  assert.equal(
    canonicalTagFilterUrl("/products", { tagsIds: "one,two", page: "2" }),
    "/products?page=2&tagIds=one%2Ctwo"
  );
  assert.equal(
    canonicalTagFilterUrl("/products", { tagsIds: "old", tagIds: "new" }),
    "/products?tagIds=new"
  );
  assert.equal(canonicalTagFilterUrl("/products", { tagIds: "one" }), null);
  assert.equal(
    canonicalTagFilterUrl("/products", {
      tagsIds: "one",
      sort: ["first", "second"],
    }),
    "/products?sort=first&sort=second&tagIds=one"
  );
});

test("legacy advanced tag IDs normalize before allowed-column validation", () => {
  const parser = getFiltersStateParser(new Set(["tagIds"]));
  const source = JSON.stringify([
    {
      id: "tagsIds",
      value: ["one", "two"],
      variant: "multiSelect",
      operator: "inArray",
      filterId: "1",
    },
  ]);
  const filters = parser.parse(source);
  assert.equal(filters?.[0]?.id, "tagIds");
  assert.deepEqual(filters?.[0]?.value, ["one", "two"]);
  assert.match(parser.serialize(filters!), /tagIds/);
});
