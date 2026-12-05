import assert from "node:assert/strict";
import test from "node:test";

import { Routes } from "@/core/routes";
import { purchaseOrdersBackHref, purchaseOrdersHref } from "@/models/purchase-orders/links";
import { purchaseOrdersSearchParamsCache } from "@/models/purchase-orders/schemas";

test("purchase order links keep the list query and receipt page independent", () => {
  const supplierId = "66a17fcb-9a86-4611-8d5e-57802a880898";
  const search = purchaseOrdersSearchParamsCache.parse({
    q: "  Café & Grano #2  ", status: "received", page: "3", recepciones: "5", supplierId,
  });
  const orderPath = `${Routes.purchaseOrders.path}/order-id`;
  const detail = new URL(purchaseOrdersHref(search, orderPath, 2), "http://localhost");
  assert.equal(detail.pathname, orderPath);
  assert.deepEqual(Object.fromEntries(detail.searchParams), {
    q: "Café & Grano #2", status: "received", page: "3", supplierId, recepciones: "2",
  });
  const list = new URL(purchaseOrdersBackHref(search), "http://localhost");
  assert.equal(list.pathname, Routes.purchaseOrders.path);
  assert.equal(list.hash, "#ordenes");
  assert.deepEqual(Object.fromEntries(list.searchParams), { q: "Café & Grano #2", status: "received", page: "3", supplierId });
});

test("purchase order links omit defaults and unknown query parameters", () => {
  const search = purchaseOrdersSearchParamsCache.parse({
    status: "unknown", page: "-2", recepciones: "2", extra: "value",
  });
  const orderPath = `${Routes.purchaseOrders.path}/order-id`;
  assert.equal(purchaseOrdersHref(search, orderPath), orderPath);
  assert.equal(purchaseOrdersBackHref(search), Routes.purchaseOrders.path);
});

test("purchase order links keep an explicitly empty supplier filter", () => {
  const search = purchaseOrdersSearchParamsCache.parse({ supplierId: "" });
  assert.equal(purchaseOrdersBackHref(search), `${Routes.purchaseOrders.path}?supplierId=#ordenes`);
});
