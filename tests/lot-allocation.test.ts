import assert from "node:assert/strict";
import test from "node:test";

import { allocateLots } from "../src/models/movements/lot-allocation";

test("FEFO precedes undated FIFO lots and splits quantities", () => {
  const date = (value: string) => new Date(value);
  assert.deepEqual(
    allocateLots([
      { id: "undated", currentQuantity: 5, expirationDate: null, createdAt: date("2020-01-01") },
      { id: "later-expiry", currentQuantity: 2, expirationDate: date("2027-01-01"), createdAt: date("2020-01-01") },
      { id: "earlier-expiry", currentQuantity: 1, expirationDate: date("2026-12-01"), createdAt: date("2021-01-01") },
    ], 4),
    [
      { id: "earlier-expiry", quantity: 1 },
      { id: "later-expiry", quantity: 2 },
      { id: "undated", quantity: 1 },
    ]
  );
  assert.equal(allocateLots([], 1), null);
});

test("FEFO breaks ties by creation date within the same expiry day", () => {
  assert.deepEqual(
    allocateLots([
      {
        id: "newer",
        currentQuantity: 1,
        expirationDate: new Date("2026-12-01T00:00:00.000Z"),
        createdAt: new Date("2026-11-02"),
      },
      {
        id: "older",
        currentQuantity: 1,
        expirationDate: new Date("2026-12-01T17:00:00.000Z"),
        createdAt: new Date("2026-11-01"),
      },
    ], 1),
    [{ id: "older", quantity: 1 }]
  );
});
