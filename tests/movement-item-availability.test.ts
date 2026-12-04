import assert from "node:assert/strict";
import test from "node:test";

import { getMovementItemAvailability } from "../src/models/movements/item-availability";

const item = { productId: "product", variantId: "variant", quantity: 3 };
const lots = [
  { id: "first", currentQuantity: 4, isExpired: false },
  { id: "second", currentQuantity: 7, isExpired: false },
  { id: "expired", currentQuantity: 7, isExpired: true },
];
const lotBalance = { quantity: 18, reservedQuantity: 2, transferableQuantity: 11, hasLots: true };

test("available movement quantity excludes reservations and other items for the same position", () => {
  const balance = { quantity: 12, reservedQuantity: 3, transferableQuantity: 9, hasLots: false };
  const items = [
    item,
    { ...item, quantity: 4 },
    { ...item, variantId: "other" },
    { ...item, quantity: 0 },
    { ...item, quantity: 1.5 },
  ];

  assert.equal(getMovementItemAvailability(items, 0, balance), 5);
  assert.equal(getMovementItemAvailability(items, 1, balance), 6);
  assert.equal(getMovementItemAvailability(items, 2, balance), 9);
  assert.equal(getMovementItemAvailability(items, 0, { ...balance, reservedQuantity: 12 }), 0);
});

test("automatic and explicit movements share eligible and physical balances", () => {
  const items = [
    item,
    { ...item, lotId: "first", quantity: 2 },
    { ...item, lotId: "expired", quantity: 4 },
    { ...item, lotId: "first", quantity: 1 },
  ];
  assert.deepEqual(
    items.map((_, index) => getMovementItemAvailability(items, index, lotBalance, lots)),
    [8, 3, 7, 2]
  );

  const mostlyReserved = { ...lotBalance, reservedQuantity: 10, transferableQuantity: 8 };
  assert.equal(getMovementItemAvailability(items, 0, mostlyReserved, lots), 1);
  assert.equal(getMovementItemAvailability(items, 1, mostlyReserved, lots), 0);

  const automaticDemand = { ...item, quantity: 10 };
  const explicitDemand = { ...item, lotId: "first", quantity: 3 };
  assert.equal(getMovementItemAvailability([automaticDemand, explicitDemand], 1, lotBalance, lots), 1);
});

test("movement availability waits for tracked lots and accounts for an emptied explicit lot", () => {
  assert.equal(getMovementItemAvailability([item], 0, lotBalance), undefined);
  assert.equal(getMovementItemAvailability([{ ...item, lotId: "no-stock" }], 0, lotBalance, lots), 0);
});
