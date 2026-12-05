import assert from "node:assert/strict";
import test from "node:test";

import { MovementReason, MovementType } from "../src/core/constants";
import { matchesMovementCatalogSelection, movementCatalogConflictSchema } from "../src/models/movements/catalog-conflict";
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

test("movement validation checks the warehouse roles separately for each type", () => {
  const originId = "00000000-0000-4000-8000-000000000001";
  const destinationId = "00000000-0000-4000-8000-000000000002";
  const items = [{
    productId: "00000000-0000-4000-8000-000000000003",
    variantId: "00000000-0000-4000-8000-000000000004",
    quantity: 1,
  }];
  const entry = { type: MovementType.ENTRY, reason: MovementReason.PURCHASE, items };
  const exit = { type: MovementType.EXIT, reason: MovementReason.SALE, items };
  const transfer = { type: MovementType.TRANSFER, reason: MovementReason.MANUAL, items };

  assert.equal(createMovementSchema.safeParse({ ...entry, warehouseDestinationId: destinationId }).success, true);
  assert.equal(createMovementSchema.safeParse({ ...exit, warehouseOriginId: originId }).success, true);
  assert.equal(createMovementSchema.safeParse({
    ...transfer, warehouseOriginId: originId, warehouseDestinationId: destinationId,
  }).success, true);

  const invalidInputs = [
    { data: entry, fields: ["warehouseDestinationId"] },
    { data: exit, fields: ["warehouseOriginId"] },
    { data: transfer, fields: ["warehouseOriginId", "warehouseDestinationId"] },
    { data: { ...entry, warehouseOriginId: originId, warehouseDestinationId: destinationId }, fields: ["warehouseOriginId"] },
    { data: { ...exit, warehouseOriginId: originId, warehouseDestinationId: destinationId }, fields: ["warehouseDestinationId"] },
    { data: { ...transfer, warehouseOriginId: originId, warehouseDestinationId: originId }, fields: ["warehouseDestinationId"] },
  ];
  for (const { data, fields } of invalidInputs) {
    const result = createMovementSchema.safeParse(data);
    assert.equal(result.success, false);
    if (!result.success) assert.deepEqual(result.error.issues.map(({ path }) => path.join(".")), fields);
  }
});

test("a rejected variant is tied to its submitted product and variant", () => {
  const productId = "00000000-0000-4000-8000-00000000000a";
  const variantId = "00000000-0000-4000-8000-00000000000b";
  const error = { code: "UNAVAILABLE_MOVEMENT_CATALOG", field: "variantId", productId };
  assert.equal(movementCatalogConflictSchema.safeParse(error).success, false);
  const rejected = movementCatalogConflictSchema.parse({ ...error, variantId });
  assert.equal(matchesMovementCatalogSelection({ productId: productId.toUpperCase(), variantId }, rejected), true);
  assert.equal(matchesMovementCatalogSelection({
    productId: "00000000-0000-4000-8000-00000000000c", variantId,
  }, rejected), false);
});
