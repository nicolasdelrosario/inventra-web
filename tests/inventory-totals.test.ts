import assert from "node:assert/strict";
import test from "node:test";

import { decodeIntegerTotal } from "../src/server/db/utils";

test("decodes inventory totals without rounding beyond JavaScript's safe integer range", () => {
  assert.equal(decodeIntegerTotal("4000000000"), 4_000_000_000);
  assert.equal(decodeIntegerTotal("9007199254740991"), Number.MAX_SAFE_INTEGER);
  assert.equal(decodeIntegerTotal("9007199254740993"), "9007199254740993");
});
