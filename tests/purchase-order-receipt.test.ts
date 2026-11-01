import assert from "node:assert/strict";
import test from "node:test";

import { UserRole } from "../src/core/constants";
import { Permission } from "../src/lib/rbac/permissions";
import { hasPermission } from "../src/lib/rbac/roles";
import {
  getReceiptQuantitiesByItem,
  sameReceiptItems,
} from "../src/models/purchase-order-items/receipt-utils";

test("aggregates receipt quantities for repeated order lines", () => {
  assert.deepEqual(
    [
      ...getReceiptQuantitiesByItem([
        { purchaseOrderItemId: "item-1", quantity: 3 },
        { purchaseOrderItemId: "item-1", quantity: 4 },
        { purchaseOrderItemId: "item-2", quantity: 2 },
      ]),
    ],
    [
      ["item-1", 7],
      ["item-2", 2],
    ]
  );
});

test("receipt replay comparison is order-independent and preserves duplicates", () => {
  const saved = [
    { purchaseOrderItemId: "item-1", quantity: 3, lotId: "lot-1" },
    { purchaseOrderItemId: "item-1", quantity: 4, lotId: "lot-2" },
  ];
  assert.equal(sameReceiptItems(saved, [...saved].reverse()), true);
  assert.equal(sameReceiptItems(saved, [saved[0]!, saved[0]!]), false);
});

test("purchase order actions use the existing role permissions", () => {
  assert.equal(hasPermission(UserRole.CLERK, Permission.CREATE_ORDER), true);
  assert.equal(hasPermission(UserRole.CLERK, Permission.READ_ORDER), true);
  assert.equal(hasPermission(UserRole.CLERK, Permission.UPDATE_ORDER), true);
  assert.equal(hasPermission(UserRole.CLERK, Permission.RECEIVE_ORDER), true);
  assert.equal(hasPermission(UserRole.CLERK, Permission.APPROVE_ORDER), false);
  assert.equal(hasPermission(UserRole.CLERK, Permission.DELETE_ORDER), false);
  assert.equal(hasPermission(UserRole.MANAGER, Permission.APPROVE_ORDER), true);
  assert.equal(hasPermission(UserRole.ADMIN, Permission.DELETE_ORDER), true);
});
