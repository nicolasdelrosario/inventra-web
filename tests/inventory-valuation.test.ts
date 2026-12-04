import assert from "node:assert/strict";
import test from "node:test";

import { formatSolesFromCents } from "../src/lib/money";
import {
  getMovementCostCents,
  getWeightedAverageUnitCostCents,
  hasUnknownPositiveValue,
} from "../src/models/kardex/valuation";
import { movementItemSchema } from "../src/models/movement-items/schemas";

test("weighted-average exits cannot exceed value and fully consume rounding remainder", () => {
  const balance = BigInt(100);
  assert.equal(getMovementCostCents(1, 3, balance), BigInt(33));
  assert.equal(getMovementCostCents(2, 3, balance), BigInt(67));
  assert.equal(getMovementCostCents(3, 3, balance), balance);
  assert.throws(() => getMovementCostCents(2, 1, balance));
  assert.throws(() => getMovementCostCents(1, 1, BigInt(-1)));
});

test("weighted average and soles formatting preserve exact large amounts", () => {
  const balance = BigInt("4294967294000000001");
  const half = BigInt("2147483647000000001");
  assert.equal(getMovementCostCents(1_000_000_000, 2_000_000_000, balance), half);
  assert.equal(getWeightedAverageUnitCostCents(1_000_000_000, half), 2_147_483_647);
  const withoutSymbol = { withSymbol: false };
  assert.equal(formatSolesFromCents(half, withoutSymbol), "21,474,836,470,000,000.01");
  assert.equal(formatSolesFromCents(Number.MAX_SAFE_INTEGER, withoutSymbol), "90,071,992,547,409.91");
  assert.equal(formatSolesFromCents(-1, withoutSymbol), "-0.01");
});

test("legacy positive stock remains unvalued until it reaches zero", () => {
  assert.equal(hasUnknownPositiveValue(1, BigInt(0)), true);
  assert.equal(hasUnknownPositiveValue(0, BigInt(0)), false);
  assert.equal(hasUnknownPositiveValue(1, BigInt(100)), false);
});

test("movement unit costs must fit the stored cents after conversion from soles", () => {
  const unitCost = movementItemSchema.shape.unitCostCents;
  assert.equal(unitCost.safeParse(21_474_836.47).success, true);
  assert.equal(unitCost.safeParse(21_474_836.48).success, false);
  assert.equal(unitCost.safeParse(null).success, true);
});
