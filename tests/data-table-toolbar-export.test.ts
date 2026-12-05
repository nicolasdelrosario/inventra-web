import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import { getExportRows } from "../src/lib/export";

const [toolbar, advancedToolbar, exportActions, pagination] = await Promise.all([
  readFile("src/components/data-table/data-table-toolbar.tsx", "utf8"),
  readFile("src/components/data-table/data-table-advanced-toolbar.tsx", "utf8"),
  readFile("src/components/data-table/table-export-actions.tsx", "utf8"),
  readFile("src/components/data-table/data-table-pagination.tsx", "utf8"),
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

test("table controls keep compact sizes without responsive minimum heights", () => {
  for (const source of [toolbar, advancedToolbar]) {
    assert.doesNotMatch(source, /\[&_button\]:min-h-/);
    assert.doesNotMatch(source, /\[&_input\]:min-h-/);
  }

  assert.match(toolbar, /<Button variant="outline" size="sm">[\s\S]*?Filtros/);
  assert.match(exportActions, /<Button\s+variant="outline"\s+size="sm"[^>]*>[\s\S]*?Exportar/);
  assert.match(pagination, /className="h-8 w-18 data-size:h-8"/);
  assert.equal((pagination.match(/className="(?:hidden )?size-8(?: lg:flex)?"/g) ?? []).length, 4);
});

test("export menu retains page, selected rows when present, and all filtered results", () => {
  assert.match(exportActions, /exportVisible\(false\)[\s\S]*?Página actual/);
  assert.match(exportActions, /selectedCount > 0[\s\S]*?exportVisible\(true\)/);
  assert.match(exportActions, /onSelect=\{exportAll\}[\s\S]*?Todos los resultados/);

  const page = [{ id: "page" }];
  const selected = [{ id: "selected" }];
  assert.deepEqual(getExportRows(page, selected, false), page);
  assert.deepEqual(getExportRows(page, selected, true), selected);
});
