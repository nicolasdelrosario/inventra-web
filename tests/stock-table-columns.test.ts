import assert from "node:assert/strict";
import test from "node:test";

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
