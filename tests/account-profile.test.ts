import assert from "node:assert/strict";
import test from "node:test";

import { updateProfileSchema } from "../src/models/account/schemas";

test("profile accepts only trimmed names and surnames", () => {
  assert.deepEqual(
    updateProfileSchema.parse({ name: " Ana ", paternalLastName: " Pérez ", maternalLastName: " Rojas " }),
    { name: "Ana", paternalLastName: "Pérez", maternalLastName: "Rojas" }
  );
  assert.equal(updateProfileSchema.safeParse({ name: "", paternalLastName: "Pérez", maternalLastName: "Rojas" }).success, false);
  assert.equal(updateProfileSchema.safeParse({ name: "Ana", paternalLastName: "Pérez", maternalLastName: "Rojas", email: "other@example.com" }).success, false);
  assert.equal(updateProfileSchema.safeParse({ name: "Ana", paternalLastName: "Pérez", maternalLastName: "Rojas", userId: "other-user" }).success, false);
});
