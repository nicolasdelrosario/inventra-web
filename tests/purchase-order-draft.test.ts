import assert from "node:assert/strict";
import test from "node:test";

import { purchaseOrderCostInSolesSchema } from "../src/models/purchase-order-items/schemas";

test("purchase draft costs convert soles to exact integer cents, including zero", () => {
  for (const [draft, cents] of [
    ["0", 0],
    ["0,00", 0],
    [" 12,34 ", 1234],
    ["12.34", 1234],
    [".05", 5],
    ["21474836.47", 2147483647],
  ] as const) {
    assert.equal(purchaseOrderCostInSolesSchema.parse(draft), cents);
  }
});

test("purchase drafts reject missing, malformed, and out-of-range costs", () => {
  for (const draft of [
    "",
    "-1",
    "1.234",
    "1e5",
    "21,474,836.47",
    "21474836.48",
    "9".repeat(400),
  ]) {
    assert.equal(
      purchaseOrderCostInSolesSchema.safeParse(draft).success,
      false
    );
  }
});
