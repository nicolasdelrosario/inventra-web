import assert from "node:assert/strict";
import test from "node:test";

import {
  formatRangeFilterValue,
  valueForOperator,
} from "../src/lib/filter-values";
import { getFiltersStateParser } from "../src/lib/parsers";
import type { ExtendedColumnFilter } from "../src/types/data-table";

test("range filter values retain decimals without locale separators", () => {
  assert.equal(formatRangeFilterValue(0), "0");
  assert.equal(formatRangeFilterValue("12.50"), "12.5");
  assert.equal(formatRangeFilterValue("1234"), "1234");
  assert.equal(formatRangeFilterValue(""), "");
  assert.equal(formatRangeFilterValue(undefined), "");
  assert.equal(formatRangeFilterValue("invalid"), "");
  assert.equal(formatRangeFilterValue("Infinity"), "");
});

test("numeric scalar and range operator transitions preserve usable values", () => {
  assert.deepEqual(valueForOperator("1", "number", "isBetween"), ["1", ""]);
  assert.equal(valueForOperator(["1", "9"], "number", "eq"), "1");
  assert.equal(valueForOperator(["", "9"], "range", "gte"), "9");
});

test("empty numeric ranges and empty operators become empty scalars", () => {
  assert.equal(valueForOperator(["", ""], "number", "eq"), "");
  assert.equal(valueForOperator("1", "number", "isEmpty"), "");
});

test("date range values are not reshaped during operator changes", () => {
  assert.equal(valueForOperator("123", "date", "isBetween"), "123");
});

test("URL parser round-trips numeric ranges with empty bounds", () => {
  const parser = getFiltersStateParser<{ costPriceCents: string }>(
    new Set(["costPriceCents"])
  );
  const filters: ExtendedColumnFilter<{ costPriceCents: string }>[] = [
    {
      id: "costPriceCents",
      value: ["1", ""],
      variant: "number" as const,
      operator: "isBetween" as const,
      filterId: "cost",
    },
  ];

  assert.deepEqual(parser.parse(parser.serialize(filters)), filters);
});
