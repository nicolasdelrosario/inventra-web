import assert from "node:assert/strict";
import test from "node:test";

import {
  getMovementCostCents,
  hasUnknownPositiveValue,
} from "../src/models/kardex/valuation";

test("weighted-average exits cannot exceed value and fully consume rounding remainder", () => {
  assert.equal(getMovementCostCents(1, 3, 100), 33);
  assert.equal(getMovementCostCents(2, 3, 100), 67);
  assert.equal(getMovementCostCents(3, 3, 100), 100);
  assert.throws(() => getMovementCostCents(2, 1, 100));
  assert.throws(() => getMovementCostCents(1, 1, -1));
});

test("legacy positive stock remains unvalued until it reaches zero", () => {
  assert.equal(hasUnknownPositiveValue(1, 0), true);
  assert.equal(hasUnknownPositiveValue(0, 0), false);
  assert.equal(hasUnknownPositiveValue(1, 100), false);
});
