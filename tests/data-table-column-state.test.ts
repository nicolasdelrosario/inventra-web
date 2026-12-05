import assert from "node:assert/strict";
import test from "node:test";

import { type ColumnDef, createTable, getCoreRowModel } from "@tanstack/react-table";

import { getLeafColumnDefinitions } from "../src/lib/data-table";
import { getSortingStateParser } from "../src/lib/parsers";

test("restores table order with the same leaf identifiers as TanStack Table", () => {
  type Row = { name: string; amount: number; position: { sku: string } };
  const columns: ColumnDef<Row>[] = [
    { accessorKey: "name", enableColumnFilter: true },
    {
      header: "Datos",
      columns: [
        { id: "total", accessorKey: "amount" },
        { accessorKey: "position.sku" },
        { accessorFn: (row) => row.amount, header: "Saldo" },
      ],
    },
  ];
  const table = createTable({
    columns,
    data: [],
    getCoreRowModel: getCoreRowModel(),
    state: {},
    onStateChange: () => {},
    renderFallbackValue: null,
  });
  const definitions = getLeafColumnDefinitions(columns);
  const ids = definitions.map(({ id }) => id);
  assert.deepEqual(ids, table.getAllLeafColumns().map(({ id }) => id));
  assert.equal(definitions[0]?.column.enableColumnFilter, true);
  const parser = getSortingStateParser(ids);
  const sorting = [
    { id: "position_sku", desc: false },
    { id: "total", desc: true },
    { id: "Saldo", desc: false },
  ];
  assert.deepEqual(parser.parse(JSON.stringify(sorting)), sorting);
  assert.equal(parser.parse(JSON.stringify([{ id: "Datos", desc: false }])), null);
});
