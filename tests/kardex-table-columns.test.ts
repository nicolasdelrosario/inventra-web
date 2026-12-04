import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { getKardexTableColumns } from "@/models/kardex/components/kardex-table-columns";

const columns = getKardexTableColumns({ products: [], warehouses: [], canReadMovement: true });

function renderCell(id: string, value: number | string | null) {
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
  assert.match(renderCell("totalCostCents", "2147483647000000001"), /21,474,836,470,000,000\.01/);
});

test("kardex columns preserve zero and display null as unavailable", () => {
  for (const id of ["entryQuantity", "exitQuantity", "balanceQuantity"]) {
    assert.match(renderCell(id, 0), />0</);
    assert.match(renderCell(id, null), /—/);
  }

  assert.match(renderCell("totalCostCents", 0), /0\.00/);
  assert.match(renderCell("totalCostCents", null), /—/);
});

test("kardex references link only to visible movements with permission", () => {
  function renderReference(canReadMovement: boolean, movementDetailId: string | null, reference: string | null) {
    const referenceColumn = getKardexTableColumns({ products: [], warehouses: [], canReadMovement })
      .find((column) => column.id === "movementReferenceNumber");
    assert.ok(referenceColumn && typeof referenceColumn.cell === "function");
    return renderToStaticMarkup(referenceColumn.cell({
      row: { original: { movementDetailId, movementReferenceNumber: reference } },
    } as never));
  }

  assert.match(renderReference(true, "movement", "TR-01"), /href="\/dashboard\/operaciones\/movimientos\/movement"/);
  assert.match(renderReference(true, "movement", null), />Ver movimiento</);
  assert.doesNotMatch(renderReference(false, "movement", "TR-01"), /href=/);
  assert.doesNotMatch(renderReference(true, null, null), /href=/);
});
