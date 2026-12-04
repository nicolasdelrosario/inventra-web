import assert from "node:assert/strict";
import test from "node:test";

import { changedAuditFields, redactAuditValues } from "../src/models/audit/redaction";

const id = "123e4567-e89b-42d3-a456-426614174000";

test("retains only safe product values, never arbitrary strings", () => {
  const output = redactAuditValues("products", {
    id,
    name: "arbitrary-password-secret",
    sku: "arbitrary-token-secret",
    categoryId: id,
    unitOfMeasureId: "not-a-uuid-secret",
    hasVariants: true,
    hasLots: "malformed-secret",
    minStock: 4,
    maxStock: Number.POSITIVE_INFINITY,
    costPriceCents: Number.MAX_SAFE_INTEGER + 1,
    salePriceCents: 125,
    unknown: { nested: { secret: "nested-secret" } },
  });

  assert.deepEqual(output, {
    id,
    categoryId: id,
    hasVariants: true,
    minStock: 4,
    salePriceCents: 125,
  });
  for (const secret of [
    "arbitrary-password-secret", "arbitrary-token-secret", "not-a-uuid-secret",
    "malformed-secret", "nested-secret",
  ]) {
    assert.equal(JSON.stringify(output).includes(secret), false);
  }
});

test("companies retain only a validated ID and boolean", () => {
  assert.deepEqual(
    redactAuditValues("companies", {
      id,
      name: "arbitrary-secret",
      country: "secret-country",
      email: "private@example.com",
      isActive: false,
    }),
    { id, isActive: false }
  );
});

test("stock reservations retain only position IDs and quantities", () => {
  const snapshot = redactAuditValues("stock", {
    id,
    productId: id,
    variantId: id,
    warehouseId: id,
    quantity: 5,
    reservedQuantity: 2,
    name: "private label",
    expectedBalance: { reservedQuantity: 1 },
    notes: "private note",
  });
  assert.deepEqual(snapshot, { id, productId: id, variantId: id, warehouseId: id, quantity: 5, reservedQuantity: 2 });
});

test("changed text metadata is an allowlisted field name only", () => {
  assert.deepEqual(changedAuditFields("companies", { name: "Before", email: "x" }, { name: "After", email: "x" }), ["name"]);
  assert.deepEqual(changedAuditFields("products", { name: "Same", description: null }, { name: "Same", description: null }), []);
  assert.deepEqual(redactAuditValues("companies", { changedFields: ["name", "email", "private", "Before"] }), { changedFields: ["name", "email"] });
  assert.deepEqual(redactAuditValues("products", { changedFields: ["sku", "name", "password"] }), { changedFields: ["name", "sku"] });
});

test("product relation snapshots retain only validated tag and custom-field IDs", () => {
  const output = redactAuditValues("products", {
    id,
    tagIds: [id, "tag-secret", null],
    customFieldIds: [id, "field-secret"],
    customFieldValues: { [id]: "sensitive-text" },
    unknown: { token: "nested-secret" },
  });
  assert.deepEqual(output, { id, tagIds: [id], customFieldIds: [id] });
  assert.equal(JSON.stringify(output).includes("secret"), false);
  assert.equal(JSON.stringify(output).includes("sensitive-text"), false);
});

test("memberships accept only UUIDs, booleans, and trusted roles", () => {
  const output = redactAuditValues("memberships", {
    id,
    userId: "bad-user-id-secret",
    companyId: id,
    role: "admin-secret",
    name: "personal-secret",
    isActive: true,
  });
  assert.deepEqual(output, { id, companyId: id, isActive: true });
});

test("movements accept only UUIDs, trusted enums, and safe item values", () => {
  const output = redactAuditValues("movements", {
    id,
    companyId: id,
    type: "entry",
    reason: "untrusted-enum-secret",
    referenceNumber: "arbitrary-reference-secret",
    warehouseOriginId: "bad-uuid-secret",
    warehouseDestinationId: id,
    responsibleUserId: null,
    items: [
      {
        productId: id,
        variantId: "invalid-uuid-secret",
        quantity: 3,
        unitCostCents: Number.NaN,
        password: "nested-secret",
      },
      { productId: id, quantity: Number.MAX_SAFE_INTEGER + 1 },
      null,
    ],
    unknown: { token: "unknown-nested-secret" },
  });

  assert.deepEqual(output, {
    id,
    companyId: id,
    type: "entry",
    warehouseDestinationId: id,
    responsibleUserId: null,
    items: [{ productId: id, quantity: 3 }, { productId: id }],
  });
  for (const secret of [
    "untrusted-enum-secret", "arbitrary-reference-secret", "bad-uuid-secret",
    "invalid-uuid-secret", "nested-secret", "unknown-nested-secret",
  ]) {
    assert.equal(JSON.stringify(output).includes(secret), false);
  }
});

test("returns an empty object for malformed top-level values", () => {
  assert.deepEqual(redactAuditValues("memberships", null), {});
  assert.deepEqual(redactAuditValues("memberships", ["token-secret"]), {});
  assert.deepEqual(redactAuditValues("memberships", "password-secret"), {});
});

test("ignores inherited allowlisted scalar fields and movement items", () => {
  const inheritedProduct = Object.assign(
    Object.create({ id, isActive: true }),
    { name: "own freeform secret" }
  );
  assert.deepEqual(redactAuditValues("products", inheritedProduct), {});

  const inheritedItem = Object.create({ productId: id, quantity: 5 });
  const movementWithInheritedItems = Object.create({
    id,
    companyId: id,
    type: "entry",
    items: [{ productId: id, quantity: 5 }],
  });
  Object.assign(movementWithInheritedItems, {
    id,
    items: [inheritedItem],
  });
  assert.deepEqual(redactAuditValues("movements", movementWithInheritedItems), {
    id,
    items: [{}],
  });

  const movement = Object.create({ items: [{ productId: id, quantity: 5 }] });
  Object.assign(movement, { id });
  assert.deepEqual(redactAuditValues("movements", movement), { id });
});
