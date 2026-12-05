import assert from "node:assert/strict";
import test from "node:test";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { MovementActivity, WarehouseStock } from "../src/models/dashboard/components/inventory-comparisons";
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
  assert.doesNotMatch(html, /report=movements/);
});

test("dashboard activity links positive quantities with an exact accessible amount", () => {
  const html = renderToStaticMarkup(createElement(MovementActivity, {
    activity: [{ day: "2026-11-02", entry: "9007199254740993", exit: 0 }],
    canViewReports: true,
  }));

  assert.match(html, /aria-label="Ver 9,007,199,254,740,993 unidades de entrada del /);
  assert.match(html, /report=movements&amp;from=2026-11-02&amp;to=2026-11-02&amp;movementType=entry#report-result/);
  assert.doesNotMatch(html, /movementType=exit/);
});

test("warehouse counts link to positive balances only with permission to view reports", () => {
  const warehouses = [{ warehouseId: "warehouse-a", warehouse: "Almacén principal", variants: 1 }];
  const visible = renderToStaticMarkup(createElement(WarehouseStock, { warehouses, canViewReports: true }));
  const readOnly = renderToStaticMarkup(createElement(WarehouseStock, { warehouses }));

  assert.match(visible, /aria-label="Ver 1 variante con existencias en Almacén principal"/);
  assert.match(visible, /report=warehouse&amp;warehouseId=warehouse-a&amp;positiveStock=true#report-result/);
  assert.match(readOnly, />1</);
  assert.doesNotMatch(readOnly, /report=warehouse/);
});
