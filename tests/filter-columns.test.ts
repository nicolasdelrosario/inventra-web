import assert from "node:assert/strict";
import test from "node:test";

import { PgDialect } from "drizzle-orm/pg-core";

import { filterColumns } from "../src/lib/filter-columns";
import { formatDate } from "../src/lib/format";
import { filterReferenceIds } from "../src/lib/reference-filters";
import { parseTableFilterDate, serializeTableFilterDate } from "../src/lib/table-filter-date";
import { lotsSearchParamsCache } from "../src/models/lots/schemas";
import { productVariantsQueryKeys, productVariantsSearchParamsCache } from "../src/models/product-variants/schemas";
import { productsSearchParamsCache } from "../src/models/products/schemas";
import { stockSearchParamsCache } from "../src/models/stocks/schemas";
import { categories, products } from "../src/server/db/schema";

function range(id: "minStock" | "costPriceCents", values: string[]) {
  const condition = filterColumns({
    table: products,
    filters: [
      {
        id,
        value: values,
        variant: "range",
        operator: "isBetween",
        filterId: "test",
      },
    ],
    joinOperator: "and",
  });
  assert.ok(condition);
  return new PgDialect().sqlToQuery(condition);
}

test("numeric ranges use inclusive bounds, including partial ranges", () => {
  const both = range("minStock", ["2", "9"]);
  assert.match(both.sql, />=/);
  assert.match(both.sql, /<=/);
  assert.deepEqual(both.params, [2, 9]);
  const lower = range("minStock", ["2", ""]);
  assert.match(lower.sql, />=/);
  assert.deepEqual(lower.params, [2]);
  const upper = range("minStock", ["", "9"]);
  assert.match(upper.sql, /<=/);
  assert.deepEqual(upper.params, [9]);
});

test("monetary range parses decimals into cents and rejects invalid input", () => {
  assert.deepEqual(
    range("costPriceCents", ["1.25", "3,50"]).params,
    [125, 350]
  );
  assert.throws(
    () => range("costPriceCents", ["not a number", ""]),
    /inválido/
  );
  assert.throws(() => range("minStock", ["Infinity", ""]), /inválido/);
  assert.throws(() => range("minStock", ["1", "2", "3"]), /inválido/);
});

test("fractional and large bounds keep their precision against integer columns", () => {
  const fractional = range("minStock", ["3.0000000000000001", ""]);
  assert.match(fractional.sql, /\$1::numeric/);
  assert.deepEqual(fractional.params, ["3.0000000000000001"]);
  const large = range("costPriceCents", ["", "21474836.48"]);
  assert.match(large.sql, /\$1::numeric/);
  assert.deepEqual(large.params, ["2147483648"]);
});

test("backend continues rejecting scalar values for numeric range operators", () => {
  assert.throws(
    () =>
      filterColumns({
        table: products,
        filters: [
          {
            id: "costPriceCents",
            value: "1",
            variant: "number",
            operator: "isBetween",
            filterId: "test",
          },
        ],
        joinOperator: "and",
      }),
    /Rango numérico de filtro inválido/
  );
});

test("reference filters reject malformed identifiers even for exclusion", () => {
  const id = "A0C75044-3DC4-4165-9830-0F071C7F2080";
  const dialect = new PgDialect();
  assert.equal(filterReferenceIds(products.categoryId, []), undefined);
  const validReference = filterReferenceIds(products.categoryId, [id]);
  assert.ok(validReference);
  assert.deepEqual(dialect.sqlToQuery(validReference).params, [id]);
  const invalidReferences = filterReferenceIds(products.categoryId, [id, "old-id"]);
  assert.ok(invalidReferences);
  assert.equal(dialect.sqlToQuery(invalidReferences).sql, "false");

  for (const [operator, value] of [
    ["eq", "old-id"],
    ["ne", "old-id"],
    ["inArray", [id, "old-id"]],
    ["notInArray", ["old-id"]],
    ["iLike", id],
  ] as const) {
    const condition = filterColumns({
      table: products,
      filters: [{
        id: "categoryId",
        value: typeof value === "string" ? value : [...value],
        variant: "multiSelect",
        operator,
        filterId: "category",
      }],
      joinOperator: "and",
    });
    assert.ok(condition);
    assert.deepEqual(dialect.sqlToQuery(condition), { sql: "false", params: [] });
  }
});

test("numeric equality and inequality convert monetary inputs to cents", () => {
  for (const operator of ["eq", "ne"] as const) {
    const condition = filterColumns({
      table: products,
      filters: [
        {
          id: "costPriceCents",
          value: "1.25",
          variant: "number",
          operator,
          filterId: "test",
        },
      ],
      joinOperator: "and",
    });
    assert.ok(condition);
    assert.deepEqual(new PgDialect().sqlToQuery(condition).params, [125]);
  }
});

test("unsupported advanced filter columns are rejected explicitly", () => {
  assert.throws(
    () =>
      filterColumns({
        table: products,
        filters: [
          {
            id: "constructor" as "name",
            value: "x",
            variant: "text",
            operator: "iLike",
            filterId: "test",
          },
        ],
        joinOperator: "and",
      }),
    /Campo de filtro no admitido/
  );
});

test("declared related filter maps to its joined column", () => {
  const condition = filterColumns({
    table: products,
    filters: [
      {
        id: "categoryName" as "name",
        value: "food",
        variant: "text",
        operator: "iLike",
        filterId: "test",
      },
    ],
    joinOperator: "and",
    relatedColumns: { categoryName: categories.name },
  });
  assert.ok(condition);
  const query = new PgDialect().sqlToQuery(condition);
  assert.match(query.sql, /"categories"\."name" ilike/i);
  assert.deepEqual(query.params, ["%food%"]);
});

test("related filter allowlist ignores inherited properties", () => {
  assert.throws(
    () =>
      filterColumns({
        table: products,
        filters: [
          {
            id: "secret" as "name",
            value: "x",
            variant: "text",
            operator: "iLike",
            filterId: "test",
          },
        ],
        joinOperator: "and",
        relatedColumns: Object.create({ secret: categories.name }),
      }),
    /Campo de filtro no admitido/
  );
});

test("basic price range parsers preserve decimals and missing endpoints", async () => {
  for (const [cache, costKey, saleKey] of [
    [productsSearchParamsCache, "costPriceCents", "salePriceCents"],
    [productVariantsSearchParamsCache, productVariantsQueryKeys.costPriceCents, productVariantsQueryKeys.salePriceCents],
  ] as const) {
    const parsed = await cache.parse({ [costKey]: ",3.50", [saleKey]: "0,1.25" });
    assert.deepEqual(parsed.costPriceCents, ["", "3.50"]);
    assert.deepEqual(parsed.salePriceCents, ["0", "1.25"]);
  }
});

test("basic quantity range parsers retain a zero and an absent lower bound", async () => {
  const stock = await stockSearchParamsCache.parse({ quantity: ",0" });
  const lots = await lotsSearchParamsCache.parse({ currentQuantity: ",0" });
  assert.deepEqual(stock.quantity, ["", "0"]);
  assert.deepEqual(lots.currentQuantity, ["", "0"]);
});

test("a table filter preserves the calendar day across time zones", async () => {
  const localDate = new Date(2026, 11, 3);
  const dateKey = Date.UTC(2026, 11, 3);
  assert.equal(serializeTableFilterDate(localDate), dateKey);
  assert.equal(parseTableFilterDate(dateKey)?.getTime(), localDate.getTime());
  const upperOnly = await lotsSearchParamsCache.parse({ expirationDate: `,${dateKey}` });
  assert.deepEqual(upperOnly.expirationDate, ["", String(dateKey)]);
  const timestampUpperOnly = await productsSearchParamsCache.parse({ createdAt: `,${dateKey}` });
  assert.deepEqual(timestampUpperOnly.createdAt, ["", String(dateKey)]);
  assert.equal(
    formatDate(new Date("2026-12-04T04:59:59.999Z")),
    formatDate(new Date(dateKey), { timeZone: "UTC" })
  );
});
