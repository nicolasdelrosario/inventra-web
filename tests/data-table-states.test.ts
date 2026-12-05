import assert from "node:assert/strict";
import test from "node:test";

import type { Column, Table } from "@tanstack/react-table";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { DataTable } from "../src/components/data-table/data-table";
import { DataTableDateFilter } from "../src/components/data-table/data-table-date-filter";
import { DataTableFacetedFilter } from "../src/components/data-table/data-table-faceted-filter";
import { DataTablePagination } from "../src/components/data-table/data-table-pagination";
import { DataTableRangePopover } from "../src/components/data-table/data-table-range-popover";
import { parseAsTablePage, parseAsTablePageSize } from "../src/lib/parsers";
import { categoriesSearchParamsCache } from "../src/models/categories/schemas";
import { membersSearchParamsCache } from "../src/models/memberships/schemas";
import { productVariantsQueryKeys, productVariantsSearchParamsCache } from "../src/models/product-variants/schemas";
import { productsSearchParamsCache } from "../src/models/products/schemas";
import { suppliersSearchParamsCache } from "../src/models/suppliers/schemas";
import { tagsSearchParamsCache } from "../src/models/tags/schemas";
import { unitsOfMeasureSearchParamsCache } from "../src/models/units-of-measure/schemas";

test("an empty table announces the result outside the scroll area and omits the footer", () => {
  const table = {
    getHeaderGroups: () => [],
    getRowModel: () => ({ rows: [] }),
    getAllColumns: () => [{ id: "name" }, { id: "sku" }, { id: "hidden" }],
    getVisibleLeafColumns: () => [{ id: "name" }, { id: "sku" }],
    getPageCount: () => 0,
    getState: () => ({ sorting: [] }),
  } as unknown as Table<unknown>;
  const markup = renderToStaticMarkup(createElement(DataTable, { label: "Productos", table }));
  assert.match(
    markup,
    /aria-hidden="true"[\s\S]*?<td[^>]*colspan="2"[^>]*>[\s\S]*?<\/table>[\s\S]*?<p role="status">Sin resultados\.<\/p>/i
  );
  assert.doesNotMatch(markup, /Filas por página|Ir a la página siguiente|filas seleccionadas/);
});

test("pagination distinguishes zero pages from unknown and positive page counts", () => {
  const renderPagination = (pageCount: number, pageIndex: number, selectedCount = 0) => {
    const table = {
      getFilteredSelectedRowModel: () => ({ rows: Array(selectedCount) }),
      getFilteredRowModel: () => ({ rows: Array(10) }),
      getState: () => ({ pagination: { pageIndex, pageSize: 10 } }),
      getPageCount: () => pageCount,
      getCanPreviousPage: () => pageIndex > 0,
      getCanNextPage: () =>
        pageCount === -1 || (pageCount > 0 && pageIndex < pageCount - 1),
      setPageSize: () => {},
      setPageIndex: () => {},
      previousPage: () => {},
      nextPage: () => {},
    } as unknown as Table<unknown>;
    return renderToStaticMarkup(
      createElement(DataTablePagination, { table })
    );
  };

  const isDisabled = (markup: string, label: string) =>
    new RegExp(
      `<button(?=[^>]*aria-label="${label}")(?=[^>]*aria-disabled="true")(?=[^>]*tabindex="-1")[^>]*>`
    ).test(markup);

  assert.equal(renderPagination(0, 3), "");
  assert.match(renderPagination(1, 0), /Página 1 de 1/);
  assert.match(renderPagination(4, 2), /Página 3 de 4/);
  assert.doesNotMatch(renderPagination(1, 0), /filas seleccionadas/);
  assert.match(renderPagination(1, 0, 2), /2 de 10 filas seleccionadas/);

  const unknownPages = renderPagination(-1, 2);
  assert.match(unknownPages, /Página 3 de —/);
  assert.equal(isDisabled(unknownPages, "Ir a la página siguiente"), false);
  assert.equal(isDisabled(unknownPages, "Ir a la página anterior"), false);
  assert.equal(isDisabled(unknownPages, "Ir a la última página"), true);
});

test("a bookmarked page beyond the results shows a direct recovery action", () => {
  const table = {
    getHeaderGroups: () => [],
    getRowModel: () => ({ rows: [] }),
    getVisibleLeafColumns: () => [{ id: "name" }],
    getPageCount: () => 3,
    getState: () => ({ pagination: { pageIndex: 99, pageSize: 10 }, sorting: [] }),
  } as unknown as Table<unknown>;
  const markup = renderToStaticMarkup(createElement(DataTable, { label: "Productos", table }));
  assert.match(markup, /Esta página ya no está disponible/);
  assert.match(markup, /<button[^>]*>Ir a la página 3<\/button>/);
});

test("pagination parses only positive, safe integers and caps interactive page size", async () => {
  for (const invalid of ["", "-1", "0", "2.5", "3abc", "1e2", "9007199254740992"]) {
    assert.equal(parseAsTablePage.parseServerSide(invalid), 1);
    assert.equal(parseAsTablePageSize.parseServerSide(invalid), 10);
  }

  const lastPage = Math.floor(Number.MAX_SAFE_INTEGER / 100);
  assert.equal(parseAsTablePage.parseServerSide(String(lastPage)), lastPage);
  assert.equal(parseAsTablePage.parseServerSide(String(lastPage + 1)), 1);
  const products = await productsSearchParamsCache.parse({ page: "2", perPage: "1001" });
  assert.equal(products.page, 2);
  assert.equal(products.perPage, 100);
});

test("administrative lists apply activity only when explicitly selected", () => {
  for (const [resource, cache, key] of [
    ["categories", categoriesSearchParamsCache, "isActive"],
    ["members", membersSearchParamsCache, "isActive"],
    ["products", productsSearchParamsCache, "isActive"],
    ["variants", productVariantsSearchParamsCache, productVariantsQueryKeys.isActive],
    ["suppliers", suppliersSearchParamsCache, "isActive"],
    ["tags", tagsSearchParamsCache, "isActive"],
    ["units", unitsOfMeasureSearchParamsCache, "isActive"],
  ] as const) {
    assert.equal(cache.parse({}).isActive, null, resource);
    assert.equal(cache.parse({ [key]: "false" }).isActive, "false", resource);
    assert.equal(cache.parse({ [key]: "true" }).isActive, "true", resource);
  }
});

test("active basic filters render an independent, named clear button", () => {
  const column = (value: unknown) => ({
    getFilterValue: () => value,
    columnDef: { meta: {} },
  }) as unknown as Column<unknown, unknown>;
  const filters = [
    ["Estado", createElement(DataTableFacetedFilter, {
      column: column(["false"]),
      title: "Estado",
      options: [{ label: "Inactivo", value: "false" }],
    })],
    ["Costo", createElement(DataTableRangePopover, {
      column: column(["1", ""]),
      title: "Costo",
    })],
    ["Creado", createElement(DataTableDateFilter, {
      column: column(["1735689600000"]),
      title: "Creado",
      multiple: true,
    })],
  ] as const;

  for (const [title, filter] of filters) {
    const markup = renderToStaticMarkup(filter);
    assert.match(
      markup,
      new RegExp(`</button><button\\b[^>]*aria-label="Limpiar filtro de ${title}"`)
    );
    assert.doesNotMatch(markup, /role="button"/);
  }
});
