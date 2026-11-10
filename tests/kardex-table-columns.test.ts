import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { getKardexTableColumns } from "@/models/kardex/components/kardex-table-columns";

const columns = getKardexTableColumns({ products: [], warehouses: [] });

function renderCell(id: string, value: number | null) {
  const column = columns.find((candidate) => candidate.id === id);
  assert.ok(column && "cell" in column && typeof column.cell === "function");
  return renderToStaticMarkup(
    column.cell({
      cell: { getValue: () => value },
    } as never)
  );
}

test("kardex quantity and cost columns use real fields and render their values", () => {
  for (const id of [
    "entryQuantity",
    "exitQuantity",
    "balanceQuantity",
    "totalCostCents",
  ]) {
    const column = columns.find((candidate) => candidate.id === id);
    assert.ok(column);
    assert.equal("accessorKey" in column ? column.accessorKey : undefined, id);
  }

  assert.match(renderCell("entryQuantity", 10), />10</);
  assert.match(renderCell("exitQuantity", 10), />10</);
  assert.match(renderCell("balanceQuantity", 10), />10</);
  assert.match(renderCell("totalCostCents", 1250), /S\/\s?12\.50/);
});

test("kardex columns preserve zero and display null as unavailable", () => {
  for (const id of ["entryQuantity", "exitQuantity", "balanceQuantity"]) {
    assert.match(renderCell(id, 0), />0</);
    assert.match(renderCell(id, null), /—/);
  }

  assert.match(renderCell("totalCostCents", 0), /0\.00/);
  assert.match(renderCell("totalCostCents", null), /—/);
});
