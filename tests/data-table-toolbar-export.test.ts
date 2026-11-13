import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import { getExportRows } from "../src/lib/export";

const [toolbar, advancedToolbar, exportActions] = await Promise.all([
  readFile("src/components/data-table/data-table-toolbar.tsx", "utf8"),
  readFile("src/components/data-table/data-table-advanced-toolbar.tsx", "utf8"),
  readFile("src/components/data-table/table-export-actions.tsx", "utf8"),
]);

test("both shared toolbars keep their content with a container-based layout", () => {
  for (const source of [toolbar, advancedToolbar]) {
    assert.match(source, /role="toolbar"/);
    assert.match(source, /@container/);
    assert.match(source, /\{children\}/);
    assert.match(source, /DataTableViewOptions/);
  }
});

test("basic filters remain available in compact and wide toolbar presentations", () => {
  assert.match(toolbar, /PopoverTrigger[\s\S]*?Filtros[\s\S]*?PopoverContent/);
  assert.match(toolbar, /columns\.map\(\(column\) => \([\s\S]*?DataTableToolbarFilter/);
  assert.match(toolbar, /DataTableToolbarFilter[\s\S]*?<Input[\s\S]*?DataTableDateFilter[\s\S]*?DataTableFacetedFilter/);
});

test("export menu retains page, selected rows when present, and all filtered results", () => {
  assert.match(exportActions, /Página actual[\s\S]*?exportTableToCSV\(table/);
  assert.match(exportActions, /selectedCount > 0[\s\S]*?onlySelected:\s*true/);
  assert.match(exportActions, /onSelect=\{exportAll\}[\s\S]*?Todos los resultados/);

  const page = [{ id: "page" }];
  const selected = [{ id: "selected" }];
  assert.deepEqual(getExportRows(page, selected, false), page);
  assert.deepEqual(getExportRows(page, selected, true), selected);
});
