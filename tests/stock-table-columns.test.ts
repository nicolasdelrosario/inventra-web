import assert from "node:assert/strict";
import test from "node:test";

import { getSortingStateParser } from "@/lib/parsers";
import { getStockTableColumns } from "@/models/stocks/components/stock-table-columns";

test("stock controls restore a saved sort by transferable quantity", () => {
  const columns = getStockTableColumns({
    products: [],
    warehouses: [],
    canAdjust: false,
    canTransfer: false,
    setRowAction: () => {},
  });
  const ids = columns.flatMap(({ id }) => id ? [id] : []);
  const sorting = [{ id: "available", desc: true }, { id: "productId", desc: false }];
  assert.deepEqual(getSortingStateParser(ids).parse(JSON.stringify(sorting)), sorting);
  assert.equal(columns.find(({ id }) => id === "available")?.meta?.label, "Transferible");
});
