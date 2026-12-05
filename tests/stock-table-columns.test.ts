import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { getSortingStateParser } from "@/lib/parsers";
import { getStockTableColumns } from "@/models/stocks/components/stock-table-columns";

test("stock controls restore a saved sort by transferable quantity", () => {
  const columns = getStockTableColumns({
    products: [],
    warehouses: [],
    canAdjust: false,
    canReadLots: false,
    canTransfer: false,
    setRowAction: () => {},
  });
  const ids = columns.flatMap(({ id }) => id ? [id] : []);
  const sorting = [{ id: "available", desc: true }, { id: "productId", desc: false }];
  assert.deepEqual(getSortingStateParser(ids).parse(JSON.stringify(sorting)), sorting);
  assert.equal(columns.find(({ id }) => id === "available")?.meta?.label, "Transferible");
});

test("stock actions remain available with only lot read permission", () => {
  const props = {
    products: [],
    warehouses: [],
    canAdjust: false,
    canTransfer: false,
    setRowAction: () => {},
  };
  const columns = getStockTableColumns({ ...props, canReadLots: true });
  assert.ok(columns.some(({ id }) => id === "actions"));
  const withoutLotAccess = getStockTableColumns({ ...props, canReadLots: false });
  assert.ok(!withoutLotAccess.some(({ id }) => id === "actions"));
  const historyOnly = getStockTableColumns({ ...props, canReadLots: false, canReadKardex: true });
  assert.ok(historyOnly.some(({ id }) => id === "actions"));
});

test("stock rows with missing references show the review status and omit actions", () => {
  const columns = getStockTableColumns({
    products: [], warehouses: [],
    canAdjust: true, canReadLots: true, canReadKardex: true, canTransfer: true,
    setRowAction: () => {},
  });
  const productCell = columns.find(({ id }) => id === "productId")?.cell;
  const actionsCell = columns.find(({ id }) => id === "actions")?.cell;
  assert.equal(typeof productCell, "function");
  assert.equal(typeof actionsCell, "function");
  if (typeof productCell !== "function" || typeof actionsCell !== "function") return;
  const original = {
    id: "stock", hasLots: true, productName: "Café", variantName: "500 g",
    variantSku: "CAFE-500", warehouseName: null as string | null,
  };
  const renderCell = (cell: typeof productCell, values: typeof original) =>
    cell({ row: { original: values } } as Parameters<typeof cell>[0]);
  assert.match(renderToStaticMarkup(renderCell(productCell, original)), /Referencias por revisar/);
  assert.equal(renderCell(actionsCell, original), null);
  const valid = { ...original, warehouseName: "Almacén Central" };
  assert.doesNotMatch(renderToStaticMarkup(renderCell(productCell, valid)), /Referencias por revisar/);
  assert.ok(renderCell(actionsCell, valid));
});

test("adjustment permission alone offers a row menu only for stock without lots", () => {
  const columns = getStockTableColumns({
    products: [],
    warehouses: [],
    canAdjust: true,
    canReadLots: false,
    canTransfer: false,
    setRowAction: () => {},
  });
  const actionsCell = columns.find(({ id }) => id === "actions")?.cell;
  assert.equal(typeof actionsCell, "function");
  if (typeof actionsCell !== "function") return;
  const original = {
    id: "stock",
    productName: "Café",
    variantName: "500 g",
    variantSku: "CAFE-500",
    warehouseName: "Almacén Central",
  };
  const renderActions = (hasLots: boolean) =>
    actionsCell({ row: { original: { ...original, hasLots } } } as Parameters<typeof actionsCell>[0]);
  assert.equal(renderActions(true), null);
  assert.ok(renderActions(false));
});
