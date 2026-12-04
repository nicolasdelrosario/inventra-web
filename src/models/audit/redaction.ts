import {
  MOVEMENT_REASONS,
  MOVEMENT_TYPES,
  USER_ROLES,
} from "@/core/constants";

export const AUDIT_ENTITIES = [
  "products", "companies", "memberships", "movements", "stock",
] as const;

export type AuditedEntity = (typeof AUDIT_ENTITIES)[number];

const textFields = {
  products: ["name", "description", "sku", "barcode", "imageUrl"],
  companies: ["name", "description", "logoUrl", "country", "ruc", "industry", "email"],
} as const;

export function changedAuditFields(
  entity: "products" | "companies",
  before: Record<string, unknown>,
  after: Record<string, unknown>
) {
  return textFields[entity].filter((field) => !Object.is(before[field], after[field]));
}

type Rule = "uuid" | "number" | "boolean" | readonly string[];
type Fields = Readonly<Record<string, Rule>>;

const uuid = "uuid" satisfies Rule;
const number = "number" satisfies Rule;
const boolean = "boolean" satisfies Rule;

const fieldAllowlist: Record<AuditedEntity, Fields> = {
  products: {
    id: uuid,
    changedFields: textFields.products,
    customFieldValuesTouched: boolean,
    categoryId: uuid,
    unitOfMeasureId: uuid,
    hasVariants: boolean,
    hasLots: boolean,
    minStock: number,
    maxStock: number,
    costPriceCents: number,
    salePriceCents: number,
    isActive: boolean,
  },
  companies: { id: uuid, changedFields: textFields.companies, isActive: boolean },
  memberships: {
    id: uuid,
    userId: uuid,
    companyId: uuid,
    role: USER_ROLES,
    isActive: boolean,
  },
  movements: {
    id: uuid,
    companyId: uuid,
    type: MOVEMENT_TYPES,
    reason: MOVEMENT_REASONS,
    warehouseOriginId: uuid,
    warehouseDestinationId: uuid,
    responsibleUserId: uuid,
  },
  stock: {
    id: uuid,
    productId: uuid,
    variantId: uuid,
    warehouseId: uuid,
    quantity: number,
    reservedQuantity: number,
  },
};

const movementItemFields: Fields = {
  productId: uuid,
  variantId: uuid,
  lotId: uuid,
  quantity: number,
  unitCostCents: number,
};

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isUuid(value: unknown): value is string {
  return typeof value === "string" &&
    /^[\da-f]{8}-[\da-f]{4}-[1-8][\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i.test(value);
}

function isSafeValue(value: unknown, rule: Rule): boolean {
  if (rule === "uuid") return value === null || isUuid(value);
  if (rule === "number") {
    return typeof value === "number" && Number.isFinite(value) &&
      value >= 0 && value <= Number.MAX_SAFE_INTEGER;
  }
  if (rule === "boolean") return typeof value === "boolean";
  return typeof value === "string" && rule.includes(value);
}

function allowedValues(value: Record<string, unknown>, fields: Fields) {
  return Object.fromEntries(Object.entries(fields).flatMap(([field, rule]) => {
    if (!Object.hasOwn(value, field)) return [];
    if (field === "changedFields" && Array.isArray(rule) && Array.isArray(value[field])) {
      const requested = value[field];
      return [[field, rule.filter((entry) => requested.includes(entry))]];
    }
    return isSafeValue(value[field], rule) ? [[field, value[field]]] : [];
  }));
}

/** Keep only validated identifiers, bounded numeric/boolean values, and trusted enums. */
export function redactAuditValues(
  entity: AuditedEntity,
  value: unknown
): Record<string, unknown> {
  if (!isPlainRecord(value)) return {};

  const redacted = allowedValues(value, fieldAllowlist[entity]);
  if (entity === "products") {
    for (const field of ["tagIds", "customFieldIds"] as const) {
      if (Object.hasOwn(value, field) && Array.isArray(value[field])) {
        redacted[field] = value[field].filter(isUuid);
      }
    }
  }
  if (
    entity === "movements" &&
    Object.hasOwn(value, "items") &&
    Array.isArray(value.items)
  ) {
    redacted.items = value.items.flatMap((item) =>
      isPlainRecord(item) ? [allowedValues(item, movementItemFields)] : []
    );
  }
  return redacted;
}
