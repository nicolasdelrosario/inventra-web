import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import { MovementReason, MovementType } from "../src/core/constants";
import { createMovementSchema } from "../src/models/movements/schemas";

test("movement cost form uses the schema field for every item", async () => {
  const [movementForm, formDefaults] = await Promise.all([
    readFile("src/models/movements/components/movement-form.tsx", "utf8"),
    readFile("src/models/movements/forms.ts", "utf8"),
  ]);

  assert.match(movementForm, /name=\{`items\[\$\{index\}\]\.unitCostCents`\}/);
  assert.match(movementForm, /unitCostCents:\s*null/);
  assert.match(formDefaults, /unitCostCents:\s*null/);
  assert.doesNotMatch(`${movementForm}\n${formDefaults}`, /\bunitCost\s*:/);

  const result = createMovementSchema.parse({
    type: MovementType.ENTRY,
    reason: MovementReason.PURCHASE,
    warehouseDestinationId: "00000000-0000-4000-8000-000000000001",
    items: [
      {
        productId: "00000000-0000-4000-8000-000000000002",
        variantId: "00000000-0000-4000-8000-000000000003",
        quantity: 2,
        unitCostCents: 12.5,
      },
    ],
  });

  assert.equal(result.items[0]?.unitCostCents, 12.5);
});

test("movement creation action is gated by CREATE_MOVEMENT", async () => {
  const [page, table, toolbar] = await Promise.all([
    readFile(
      "src/app/(protected)/dashboard/operaciones/movimientos/page.tsx",
      "utf8"
    ),
    readFile("src/models/movements/components/movements-table.tsx", "utf8"),
    readFile(
      "src/models/movements/components/movements-table-toolbar-actions.tsx",
      "utf8"
    ),
  ]);

  assert.match(
    page,
    /canCreate=\{hasPermission\(session\.role, Permission\.CREATE_MOVEMENT\)\}/
  );
  assert.match(table, /canCreate:\s*boolean/);
  assert.match(
    table,
    /MovementsTableToolbarActions[^>]*canCreate=\{canCreate\}/
  );
  assert.match(toolbar, /\{canCreate\s*&&\s*<CreateMovementSheet[^>]*\/>\}/);
});
