import assert from "node:assert/strict";
import test from "node:test";

import {
  formatRangeFilterValue,
  valueForOperator,
} from "../src/lib/filter-values";
import { getFiltersStateParser } from "../src/lib/parsers";
import { getRelativeDateRange, parseRelativeDateFilter } from "../src/lib/relative-date-filter";
import type { ExtendedColumnFilter } from "../src/types/data-table";

test("range filter values retain decimals without locale separators", () => {
  assert.equal(formatRangeFilterValue(0), "0");
  assert.equal(formatRangeFilterValue("12.50"), "12.50");
  assert.equal(formatRangeFilterValue(" +12,50 "), "12.50");
  assert.equal(formatRangeFilterValue("3."), "3");
  assert.equal(formatRangeFilterValue("1e3"), "");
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

test("switching between absolute and relative date filters clears the previous value", () => {
  assert.equal(valueForOperator("1796256000000", "date", "isRelativeToToday", "eq"), "");
  assert.equal(valueForOperator("-1 days", "dateRange", "isBetween", "isRelativeToToday"), "");
});

test("relative ranges follow Lima midnight and preserve whole-day periods", () => {
  const beforeMidnight = new Date("2026-12-04T04:59:59.999Z");
  const afterMidnight = new Date("2026-12-04T05:00:00.000Z");
  assert.deepEqual(getRelativeDateRange("0 days", beforeMidnight), {
    start: new Date("2026-12-03T00:00:00.000Z"),
    end: new Date("2026-12-04T00:00:00.000Z"),
  });
  assert.deepEqual(getRelativeDateRange("-1 weeks", afterMidnight), {
    start: new Date("2026-11-27T00:00:00.000Z"),
    end: new Date("2026-12-04T00:00:00.000Z"),
  });
  assert.deepEqual(getRelativeDateRange("+1 months", afterMidnight), {
    start: new Date("2027-01-03T00:00:00.000Z"),
    end: new Date("2027-02-02T00:00:00.000Z"),
  });
  assert.equal(parseRelativeDateFilter("1796256000000"), null);
  assert.equal(parseRelativeDateFilter("1.5 weeks"), null);
  assert.equal(getRelativeDateRange("40000000 months", afterMidnight), null);
});
