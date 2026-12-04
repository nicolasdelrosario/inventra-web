import assert from "node:assert/strict";
import test from "node:test";

import { productOptionsSearchParamsCache } from "../src/models/product-options/schemas";
import { productSuppliersSearchParamsCache } from "../src/models/product-suppliers/schemas";
import { productVariantsSearchParamsCache } from "../src/models/product-variants/schemas";
import { scopeLegacyProductDetailParams } from "../src/models/products/detail-search-params";

test("product tables only read their own pagination, sort and filter state", () => {
  const sort = [{ id: "supplierName", desc: false }];
  const search = {
    "suppliers.page": "2",
    "suppliers.perPage": "25",
    "suppliers.sort": JSON.stringify(sort),
    "suppliers.supplierName": "Repuestos",
    "options.page": "3",
    "options.name": "Color",
    "variants.name": "Rojo",
    "variants.filterFlag": "commandFilters",
  };

  const suppliers = productSuppliersSearchParamsCache.parse(search);
  assert.equal(suppliers.page, 2);
  assert.equal(suppliers.perPage, 25);
  assert.equal(suppliers.supplierName, "Repuestos");
  assert.deepEqual(suppliers.sort, sort);
  assert.equal(suppliers.filterFlag, null);

  const options = productOptionsSearchParamsCache.parse(search);
  assert.equal(options.name, "Color");
  assert.equal(options.page, 3);
  assert.equal(options.perPage, 10);
  assert.deepEqual(options.sort, [{ id: "createdAt", desc: true }]);

  const variants = productVariantsSearchParamsCache.parse(search);
  assert.equal(variants.name, "Rojo");
  assert.equal(variants.page, 1);
  assert.equal(variants.filterFlag, "commandFilters");
  assert.equal(scopeLegacyProductDetailParams(search), undefined);
});

test("legacy product links retain compatible criteria and respect scoped values", () => {
  const supplier = { id: "supplierName", value: "Repuestos", variant: "text", operator: "iLike", filterId: "supplier" };
  const variant = { id: "sku", value: "AZUL", variant: "text", operator: "iLike", filterId: "sku" };
  const sorting = [{ id: "supplierName", desc: false }, { id: "createdAt", desc: true }];
  const search = {
    page: "2",
    name: "Color",
    filterFlag: "advancedFilters",
    filters: JSON.stringify([supplier, variant]),
    sort: JSON.stringify(sorting),
    "options.page": "4",
    "variants.name": "Azul",
    notice: ["one", "two"],
  };
  const scoped = scopeLegacyProductDetailParams(search);
  assert.ok(scoped);
  assert.deepEqual(scoped.notice, search.notice);
  assert.equal(scopeLegacyProductDetailParams(scoped), undefined);
  assert.equal(search.page, "2");

  const suppliers = productSuppliersSearchParamsCache.parse(scoped);
  assert.equal(suppliers.page, 2);
  assert.equal(suppliers.filterFlag, "advancedFilters");
  assert.deepEqual(suppliers.filters, [supplier]);
  assert.deepEqual(suppliers.sort, sorting);

  const options = productOptionsSearchParamsCache.parse(scoped);
  assert.equal(options.page, 4);
  assert.equal(options.name, "Color");
  assert.deepEqual(options.filters, []);
  assert.deepEqual(options.sort, [sorting[1]]);

  const variants = productVariantsSearchParamsCache.parse(scoped);
  assert.equal(variants.name, "Azul");
  assert.deepEqual(variants.filters, [variant]);
});
