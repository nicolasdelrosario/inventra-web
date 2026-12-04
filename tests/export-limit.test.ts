import assert from "node:assert/strict";
import test from "node:test";

import {
  escapeCSVCell,
  exportSearchParams,
  getExportRows,
  getExportValue,
  limitExportRows,
} from "../src/lib/export";

test("export query retains repeated URL parameters like the listing", () => {
  const params = exportSearchParams("name=one&name=two&tagIds=a%2Cb");
  assert.deepEqual({ ...params }, { name: ["one", "two"], tagIds: "a,b" });
});

test("page and selected export scopes use only provided visible rows", () => {
  const visiblePage = [{ id: "page-1" }, { id: "page-2" }];
  const selectedVisible = [{ id: "page-2" }];

  assert.deepEqual(
    getExportRows(visiblePage, selectedVisible, false),
    visiblePage
  );
  assert.deepEqual(
    getExportRows(visiblePage, selectedVisible, true),
    selectedVisible
  );
});

test("export limit retains up to 1000 rows and marks truncation beyond it", () => {
  const complete = limitExportRows(Array.from({ length: 1000 }, (_, i) => i));
  assert.equal(complete.rows.length, 1000);
  assert.equal(complete.truncated, false);
  assert.equal(complete.limit, 1000);

  const truncated = limitExportRows(Array.from({ length: 1001 }, (_, i) => i));
  assert.equal(truncated.rows.length, 1000);
  assert.equal(truncated.truncated, true);
  assert.equal(truncated.rows[999], 999);
});

test("nested list values export as readable CSV text", () => {
  assert.equal(
    escapeCSVCell([{ value: "Rojo" }, { value: "Azul" }]),
    '"Rojo, Azul"'
  );
});

test("all-results export matches computed table column values", () => {
  assert.equal(
    getExportValue("products", { costPriceCents: 125 }, "costPriceCents"),
    1.25
  );
  assert.equal(
    getExportValue("stocks", { quantity: 8, reservedQuantity: 3, available: 2 }, "available"),
    2
  );
  assert.equal(
    getExportValue(
      "members",
      { name: "Ada", paternalLastName: "Lovelace", maternalLastName: "Byron" },
      "name"
    ),
    "Ada Lovelace Byron"
  );
  assert.equal(
    getExportValue(
      "products",
      { categoryId: "uuid", categoryName: "Comida" },
      "categoryId"
    ),
    "Comida"
  );
  assert.equal(
    getExportValue(
      "stocks",
      { productId: "uuid", productName: "Pan" },
      "productId"
    ),
    "Pan"
  );
  assert.deepEqual(
    getExportValue("products", { tags: [{ name: "Fresco" }] }, "tagIds"),
    [{ name: "Fresco" }]
  );
  assert.equal(escapeCSVCell([{ name: "Fresco" }]), '"Fresco"');
  assert.equal(
    getExportValue(
      "lots",
      { warehouseId: "uuid", warehouseName: "Central" },
      "warehouseId"
    ),
    "Central"
  );
  assert.equal(
    getExportValue(
      "movements",
      { warehouseOriginId: "uuid", warehouseOriginName: "Norte" },
      "warehouseOriginId"
    ),
    "Norte"
  );
  assert.equal(
    getExportValue(
      "movementItems",
      { lotId: "uuid", lotNumber: "L-01" },
      "lotId"
    ),
    "L-01"
  );
  assert.equal(
    getExportValue(
      "movements",
      { responsibleUserName: "Ana", responsibleUserLastName: "Ríos" },
      "responsibleUserId"
    ),
    "Ana Ríos"
  );
  assert.equal(getExportValue("kardex", { type: "entry" }, "type"), "Entrada");
  assert.equal(
    getExportValue("movements", { reason: "purchase" }, "reason"),
    "Compra"
  );
});
