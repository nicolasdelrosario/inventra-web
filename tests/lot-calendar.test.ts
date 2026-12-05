import assert from "node:assert/strict";
import test from "node:test";

import {
  createLotFormSchema,
  createLotSchema,
  updateLotFormSchema,
  updateLotSchema,
} from "../src/models/lots/schemas";

const position = {
  productId: "4e7d1938-f194-4407-abb4-e0dc9e84107e",
  variantId: "9ce73731-fe18-4e63-9086-d91c94182ad9",
  warehouseId: "2ad7846a-e42f-4d1e-861b-4619ed147986",
  lotNumber: "CALENDARIO",
};

test("lot forms and API compare manufacture and expiry by UTC calendar day", () => {
  const manufactureDate = new Date("2026-12-04T18:00:00Z");
  const sameDay = new Date("2026-12-04T00:00:00Z");
  const previousDay = new Date("2026-12-03T23:59:59.999Z");
  const cases = [
    { expirationDate: sameDay, allowed: true },
    { expirationDate: previousDay, allowed: false },
    { expirationDate: null, allowed: true },
  ];

  for (const { expirationDate, allowed } of cases) {
    for (const schema of [createLotFormSchema, updateLotFormSchema]) {
      const result = schema.safeParse({ ...position, manufactureDate, expirationDate });
      assert.equal(result.success, allowed);
      if (!result.success) assert.deepEqual(result.error.issues[0]?.path, ["expirationDate"]);
    }
    for (const schema of [createLotSchema, updateLotSchema]) {
      const result = schema.safeParse({
        ...position,
        manufactureDate: manufactureDate.toISOString(),
        expirationDate: expirationDate?.toISOString() ?? null,
      });
      assert.equal(result.success, allowed);
      if (result.success) assert.deepEqual(result.data.expirationDate, expirationDate);
      else assert.deepEqual(result.error.issues[0]?.path, ["expirationDate"]);
    }
  }
});

test("lot patches distinguish an omitted date from a date to clear", () => {
  assert.deepEqual(updateLotSchema.parse({ lotNumber: "Renombrado" }), { lotNumber: "Renombrado" });
  assert.deepEqual(updateLotSchema.parse({ expirationDate: null }), { expirationDate: null });
  assert.deepEqual(updateLotSchema.parse({ manufactureDate: "2026-12-04T00:00:00Z" }), {
    manufactureDate: new Date("2026-12-04T00:00:00Z"),
  });
  assert.equal(updateLotSchema.safeParse({}).success, false);
});
