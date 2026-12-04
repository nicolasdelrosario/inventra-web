import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import type { Table } from "@tanstack/react-table";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { DataTable } from "../src/components/data-table/data-table";
import { DataTablePagination } from "../src/components/data-table/data-table-pagination";
import { parseAsTablePage, parseAsTablePageSize } from "../src/lib/parsers";
import { productsSearchParamsCache } from "../src/models/products/schemas";

const dataTable = await readFile(
  new URL("../src/components/data-table/data-table.tsx", import.meta.url),
  "utf8"
);

test("empty state is independent of the horizontally scrolling table content", () => {
  assert.match(dataTable, /role="status"[\s\S]*?Sin resultados\./);
  assert.match(
    dataTable,
    /<TableCell[\s\S]*?className="h-24 text-center"\s*\/>/
  );
  assert.match(dataTable, /aria-hidden="true"/);
});

test("pagination distinguishes zero pages from unknown and positive page counts", () => {
  const renderPagination = (pageCount: number, pageIndex: number) => {
    const table = {
      getFilteredSelectedRowModel: () => ({ rows: [] }),
      getFilteredRowModel: () => ({ rows: [] }),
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
      `<button(?=[^>]*aria-label="${label}")(?=[^>]*\\sdisabled(?:=|\\s|>))[^>]*>`
    ).test(markup);

  const zeroPages = renderPagination(0, 3);
  assert.match(zeroPages, /Página 0 de 0/);
  for (const label of [
    "Ir a la primera página",
    "Ir a la página anterior",
    "Ir a la página siguiente",
    "Ir a la última página",
  ]) {
    assert.ok(isDisabled(zeroPages, label), `${label} debe estar deshabilitado`);
  }

  assert.match(renderPagination(1, 0), /Página 1 de 1/);
  assert.match(renderPagination(4, 2), /Página 3 de 4/);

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
    getAllColumns: () => [{ id: "name" }],
    getPageCount: () => 3,
    getState: () => ({ pagination: { pageIndex: 99, pageSize: 10 } }),
  } as unknown as Table<unknown>;
  const markup = renderToStaticMarkup(createElement(DataTable, { table }));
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
