import assert from "node:assert/strict";
import test from "node:test";

import { MovementReason, MovementType } from "../src/core/constants";
import { createMovementSchema } from "../src/models/movements/schemas";

test("movement validation explains that a valid variant must be selected", () => {
  const result = createMovementSchema.safeParse({
    type: MovementType.ENTRY,
    reason: MovementReason.PURCHASE,
    warehouseDestinationId: "00000000-0000-4000-8000-000000000001",
    items: [
      {
        productId: "00000000-0000-4000-8000-000000000002",
        variantId: "",
        quantity: 1,
      },
    ],
  });

  assert.equal(result.success, false);
  if (!result.success) {
    assert.equal(
      result.error.issues.find((issue) => issue.path.join(".") === "items.0.variantId")
        ?.message,
      "Selecciona una variante válida."
    );
  }
});
