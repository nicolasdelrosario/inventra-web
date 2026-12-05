import assert from "node:assert/strict";
import test from "node:test";

import { createCompanySchema, updateCompanySchema } from "../src/models/companies/schemas";

test("company fields are trimmed before validation on creation and update", () => {
  const data = { name: " Taller ", country: " PE ", ruc: " 10420260182 ", email: " taller@example.test " };
  const normalized = { name: "Taller", country: "PE", ruc: "10420260182", email: "taller@example.test" };
  for (const schema of [createCompanySchema, updateCompanySchema]) {
    assert.deepEqual(schema.parse(data), normalized);
    for (const invalid of [{ name: " " }, { country: " P " }, { ruc: "abcdefghijk" }, { email: "sin-arroba" }]) {
      assert.equal(schema.safeParse({ ...data, ...invalid }).success, false);
    }
  }
});

test("clearing company fields differs from omitting them in a patch", () => {
  assert.deepEqual(updateCompanySchema.parse({
    description: " ", logoUrl: "", industry: " ", ruc: "", email: " ",
  }), {
    description: null, logoUrl: null, industry: null, ruc: null, email: null,
  });
  assert.deepEqual(updateCompanySchema.parse({ name: "Otro nombre" }), { name: "Otro nombre" });
  assert.deepEqual(updateCompanySchema.parse({ ruc: null, email: null }), { ruc: null, email: null });
});
