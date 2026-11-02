import assert from "node:assert/strict";
import test from "node:test";

import { buildCSV, escapeCSVCell } from "../src/lib/export";

test("CSV cells escape delimiters, quotes and line breaks", () => {
  assert.equal(escapeCSVCell('a,"b"\nc'), '"a,""b""\nc"');
  assert.equal(escapeCSVCell(null), "");
  assert.equal(escapeCSVCell(42), '"42"');
  assert.equal(
    escapeCSVCell(new Date("2026-01-01T00:00:00Z")),
    '"2026-01-01T00:00:00.000Z"'
  );
});

test("CSV files escape headers and each row consistently", () => {
  assert.equal(
    buildCSV(
      ["name,code", "=header"],
      [
        ['a"b', "  =1"],
        ["line\ntext", 5],
      ]
    ),
    '"name,code","\'=header"\n"a""b","\'  =1"\n"line\ntext","5"'
  );
});

test("CSV text neutralizes spreadsheet formulas including whitespace prefixes", () => {
  for (const value of [
    "=1+1",
    "+cmd",
    "-1",
    "@x",
    "  =1",
    "\ttext",
    "\rtext",
    "\ntext",
  ]) {
    assert.equal(escapeCSVCell(value), `"'${value}"`);
  }
  assert.equal(escapeCSVCell(-1), '"-1"');
  assert.equal(escapeCSVCell("normal"), '"normal"');
});
