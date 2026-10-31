import assert from "node:assert/strict";
import test from "node:test";

import { getApiErrorMessage } from "../src/lib/api-error";

test("extracts a safe message from API errors or uses the fallback", () => {
  assert.equal(getApiErrorMessage({ value: { message: "Sin permiso" } }, "Error"), "Sin permiso");
  assert.equal(getApiErrorMessage({ message: "Inválido" }, "Error"), "Inválido");
  assert.equal(getApiErrorMessage({ value: { message: 123 } }, "Error"), "Error");
  assert.equal(getApiErrorMessage(null, "Error"), "Error");
});
