import assert from "node:assert/strict";
import test from "node:test";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { MovementActivity } from "../src/models/dashboard/components/inventory-comparisons";
import { decodeIntegerTotal } from "../src/server/db/utils";

test("decodes inventory totals without rounding beyond JavaScript's safe integer range", () => {
  assert.equal(decodeIntegerTotal("4000000000"), 4_000_000_000);
  assert.equal(decodeIntegerTotal("9007199254740991"), Number.MAX_SAFE_INTEGER);
  assert.equal(decodeIntegerTotal("9007199254740993"), "9007199254740993");
});

test("dashboard movements display the full quantity beside its UTC day", () => {
  const html = renderToStaticMarkup(createElement(MovementActivity, {
    activity: [{ day: "2026-11-02", entry: "9007199254740993", exit: 0 }],
  }));

  assert.match(html, /<time dateTime="2026-11-02">/i);
  assert.match(html, />9,007,199,254,740,993</);
  assert.match(html, />0</);
});
