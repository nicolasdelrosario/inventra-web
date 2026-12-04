import assert from "node:assert/strict";
import test from "node:test";

import { UserRole } from "../src/core/constants";
import { Permission } from "../src/lib/rbac/permissions";
import { hasPermission } from "../src/lib/rbac/roles";
import { productCustomFieldValuesSchema } from "../src/models/custom-fields/schemas";
import {
  canChangeCustomFieldType,
  canDeleteCustomField,
  customFieldDefinitionSchema,
  getProductCustomFieldErrors,
  validateCustomFieldValue,
} from "../src/models/custom-fields/validation";

test("custom field definitions are strict, product-only and require a supported type and name", () => {
  assert.equal(
    customFieldDefinitionSchema.safeParse({ name: " Color ", entity: "product", type: "text" }).success,
    true
  );
  for (const definition of [
    { name: "  ", entity: "product", type: "text" },
    { name: "Color", entity: "customer", type: "text" },
    { name: "Color", entity: "product", type: "money" },
    { name: "Color", entity: "product", type: "text", extra: true },
    null,
  ]) {
    assert.equal(customFieldDefinitionSchema.safeParse(definition).success, false);
  }
});

test("custom values accept omission and exact supported types only", () => {
  const valid: Record<string, unknown> = {
    text: "",
    number: 0,
    date: "2024-02-29",
    boolean: false,
  };
  for (const [type, value] of Object.entries(valid) as ["text" | "number" | "date" | "boolean", unknown][]) {
    assert.equal(validateCustomFieldValue(type, value).success, true, type);
    assert.equal(validateCustomFieldValue(type, undefined).success, true, `${type} omitted`);
    assert.equal(validateCustomFieldValue(type, null).success, false, `${type} null`);
  }

  assert.equal(validateCustomFieldValue("number", Number.NaN).success, false);
  assert.equal(validateCustomFieldValue("number", Infinity).success, false);
  assert.equal(validateCustomFieldValue("text", 1).success, false);
  assert.equal(validateCustomFieldValue("boolean", "false").success, false);
  assert.equal(validateCustomFieldValue("date", "0000-01-01").success, false);
  assert.equal(validateCustomFieldValue("date", "0001-01-01").success, true);
  assert.equal(validateCustomFieldValue("date", "0099-12-31").success, true);
  assert.equal(validateCustomFieldValue("date", "1900-02-29").success, false);
  assert.equal(validateCustomFieldValue("date", "2023-02-29").success, false);
  assert.equal(validateCustomFieldValue("date", "2024-04-31").success, false);
  assert.equal(validateCustomFieldValue("date", "2024-2-09").success, false);
});

test("record entries explicitly set to undefined are accepted as omitted values", () => {
  const fieldId = "00000000-0000-4000-8000-000000000001";
  assert.deepEqual(productCustomFieldValuesSchema.parse({ [fieldId]: undefined }), { [fieldId]: undefined });
});

test("product form flags invalid drafts while preserving exact values and explicit clearing", () => {
  const fields = [
    { id: "description", fieldType: "text" },
    { id: "amount", fieldType: "number" },
    { id: "expiration", fieldType: "date" },
    { id: "returnable", fieldType: "boolean" },
  ] as const;
  assert.deepEqual(getProductCustomFieldErrors(fields, undefined), {});
  assert.deepEqual(getProductCustomFieldErrors(fields, {
    description: "", amount: 0, expiration: "2024-02-29", returnable: false,
  }), {});
  assert.deepEqual(getProductCustomFieldErrors(fields, {
    description: null, amount: "1e", expiration: "2024-02-30", returnable: false,
  }), {
    amount: "Ingresa un número válido.",
    expiration: "Ingresa una fecha válida.",
  });
});

test("field type changes and deletion with values are rejected", () => {
  assert.equal(canChangeCustomFieldType("text", "text"), true);
  assert.equal(canChangeCustomFieldType("text", "number"), false);
  assert.equal(canDeleteCustomField(false), true);
  assert.equal(canDeleteCustomField(true), false);
});

test("only administrators have definition-management permission", () => {
  assert.equal(hasPermission(UserRole.ADMIN, Permission.MANAGE_CUSTOM_FIELDS), true);
  assert.equal(hasPermission(UserRole.SUPER_ADMIN, Permission.MANAGE_CUSTOM_FIELDS), true);
  assert.equal(hasPermission(UserRole.MANAGER, Permission.MANAGE_CUSTOM_FIELDS), false);
  assert.equal(hasPermission(UserRole.CLERK, Permission.MANAGE_CUSTOM_FIELDS), false);
  assert.equal(hasPermission(UserRole.VIEWER, Permission.MANAGE_CUSTOM_FIELDS), false);
});
