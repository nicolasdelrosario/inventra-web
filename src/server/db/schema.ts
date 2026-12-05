import { sql } from "drizzle-orm";
import {
  AnyPgColumn,
  bigint,
  boolean,
  check,
  date,
  doublePrecision,
  foreignKey,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

import {
  MOVEMENT_REASONS,
  MOVEMENT_TYPES,
  PURCHASE_ORDER_STATUSES,
  PurchaseOrderStatus,
  TAG_ENTITY_TYPES,
  USER_ROLES,
  UserRole,
} from "@/core/constants";

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
};

export const roleEnum = pgEnum("role", USER_ROLES);
export const movementTypeEnum = pgEnum("movement_type", MOVEMENT_TYPES);
export const movementReasonEnum = pgEnum("movement_reason", MOVEMENT_REASONS);
export const tagEntityEnum = pgEnum("tag_entity_type", TAG_ENTITY_TYPES);
export const purchaseOrderStatusEnum = pgEnum(
  "purchase_order_status",
  PURCHASE_ORDER_STATUSES
);

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),

  name: text("name").notNull(),
  paternalLastName: text("paternal_last_name").notNull(),
  maternalLastName: text("maternal_last_name").notNull(),
  avatar: text("avatar"),

  email: text("email").unique().notNull(),
  password: text("password").notNull(),

  isActive: boolean("is_active").default(true).notNull(),
  sessionVersion: integer("session_version").notNull().default(0),

  resetPasswordToken: text("reset_password_token"),
  resetPasswordExpires: timestamp("reset_password_expires", {
    withTimezone: true,
  }),

  ...timestamps,
});

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;

export const passwordRecoveryRateEvents = pgTable(
  "password_recovery_rate_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    key: text("key").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("password_recovery_rate_events_created_idx").on(table.createdAt),
    index("password_recovery_rate_events_key_created_idx").on(
      table.key,
      table.createdAt
    ),
  ]
);

export const companies = pgTable("companies", {
  id: uuid("id").primaryKey().defaultRandom(),

  email: text("email").unique(),
  name: text("name").notNull(),
  description: text("description"),
  logoUrl: text("logo_url"),

  ruc: varchar("ruc", { length: 30 }).unique(),
  country: text("country").notNull(),
  industry: text("industry"),

  isActive: boolean("is_active").default(true).notNull(),

  ...timestamps,
});

export type Company = typeof companies.$inferSelect;
export type NewCompany = typeof companies.$inferInsert;

export const demoSpaces = pgTable(
  "demo_spaces",
  {
    companyId: uuid("company_id")
      .primaryKey()
      .references(() => companies.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("demo_spaces_expires_idx").on(table.expiresAt)]
);

export const demoCreationRateEvents = pgTable(
  "demo_creation_rate_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ipHash: text("ip_hash").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("demo_creation_rate_events_ip_created_idx").on(
      table.ipHash,
      table.createdAt
    ),
    index("demo_creation_rate_events_created_idx").on(table.createdAt),
  ]
);

export const memberships = pgTable(
  "memberships",
  {
    id: uuid("id").primaryKey().defaultRandom(),

    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    companyId: uuid("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),

    role: roleEnum("role").notNull().default(UserRole.VIEWER),

    isActive: boolean("is_active").default(true).notNull(),

    ...timestamps,
  },
  (table) => [unique("unique_user_company").on(table.userId, table.companyId)]
);

export type Membership = typeof memberships.$inferSelect;
export type NewMembership = typeof memberships.$inferInsert;

export const membershipInvitations = pgTable(
  "membership_invitations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    companyId: uuid("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    email: text("email").notNull(),
    role: roleEnum("role").notNull(),
    tokenHash: text("token_hash").notNull().unique(),
    invitedByUserId: uuid("invited_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    acceptedAt: timestamp("accepted_at", { withTimezone: true }),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    check(
      "membership_invitations_email_normalized_check",
      sql`${table.email} = lower(btrim(${table.email}))`
    ),
    check(
      "membership_invitations_role_not_super_admin_check",
      sql`${table.role} <> 'super_admin'`
    ),
    index("membership_invitations_company_created_idx").on(
      table.companyId,
      table.createdAt
    ),
    index("membership_invitations_expires_idx").on(table.expiresAt),
    uniqueIndex("membership_invitations_pending_company_email_unique_idx")
      .on(table.companyId, table.email)
      .where(sql`${table.acceptedAt} IS NULL AND ${table.revokedAt} IS NULL`),
  ]
);

export type MembershipInvitation = typeof membershipInvitations.$inferSelect;
export type NewMembershipInvitation = typeof membershipInvitations.$inferInsert;

export const categories = pgTable(
  "categories",
  {
    id: uuid("id").primaryKey().defaultRandom(),

    name: text("name").notNull(),
    description: text("description"),

    parentId: uuid("parent_id").references((): AnyPgColumn => categories.id, {
      onDelete: "set null",
    }),

    companyId: uuid("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),

    isActive: boolean("is_active").default(true).notNull(),

    ...timestamps,
  },
  (t) => [
    index("categories_parent_idx").on(t.parentId),
    index("categories_company_idx").on(t.companyId),
    uniqueIndex("categories_name_company_unique").on(t.name, t.companyId),
  ]
);

export type Category = typeof categories.$inferSelect;
export type NewCategory = typeof categories.$inferInsert;

export const unitsOfMeasure = pgTable(
  "units_of_measure",
  {
    id: uuid("id").primaryKey().defaultRandom(),

    name: text("name").notNull(),
    symbol: text("symbol").notNull(),

    companyId: uuid("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),

    isActive: boolean("is_active").default(true).notNull(),

    ...timestamps,
  },
  (t) => [
    index("units_company_idx").on(t.companyId),
    uniqueIndex("units_name_company_unique").on(t.name, t.companyId),
    uniqueIndex("units_symbol_company_unique").on(t.symbol, t.companyId),
  ]
);

export type UnitOfMeasure = typeof unitsOfMeasure.$inferSelect;
export type NewUnitOfMeasure = typeof unitsOfMeasure.$inferInsert;

export const suppliers = pgTable(
  "suppliers",
  {
    id: uuid("id").primaryKey().defaultRandom(),

    name: text("name").notNull(),
    contact: text("contact"),

    email: text("email"),
    phone: text("phone"),

    ruc: varchar("ruc", { length: 30 }),

    address: text("address"),
    notes: text("notes"),

    companyId: uuid("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),

    isActive: boolean("is_active").default(true).notNull(),

    ...timestamps,
  },
  (t) => [
    index("suppliers_company_idx").on(t.companyId),
    unique("suppliers_company_id_id_unique_idx").on(t.companyId, t.id),
  ]
);

export type Supplier = typeof suppliers.$inferSelect;
export type NewSupplier = typeof suppliers.$inferInsert;

export const tags = pgTable(
  "tags",
  {
    id: uuid("id").primaryKey().defaultRandom(),

    name: text("name").notNull(),
    color: text("color").notNull(),

    companyId: uuid("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),

    isActive: boolean("is_active").default(true).notNull(),

    ...timestamps,
  },
  (t) => [
    uniqueIndex("tags_name_company_unique").on(t.name, t.companyId),
    index("tags_company_idx").on(t.companyId),
  ]
);

export type Tag = typeof tags.$inferSelect;
export type NewTag = typeof tags.$inferInsert;

export const taggings = pgTable(
  "taggings",
  {
    id: uuid("id").primaryKey().defaultRandom(),

    entityType: tagEntityEnum("entity_type").notNull(),
    entityId: uuid("entity_id").notNull(),

    companyId: uuid("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),

    tagId: uuid("tag_id")
      .notNull()
      .references(() => tags.id, { onDelete: "cascade" }),

    ...timestamps,
  },
  (t) => [
    uniqueIndex("taggings_unique").on(
      t.tagId,
      t.entityType,
      t.entityId,
      t.companyId
    ),
    index("taggings_entity_idx").on(t.entityType, t.entityId),
    index("taggings_tag_idx").on(t.tagId),
    index("taggings_company_idx").on(t.companyId),
  ]
);

export type Tagging = typeof taggings.$inferSelect;
export type NewTagging = typeof taggings.$inferInsert;

export const products = pgTable(
  "products",
  {
    id: uuid("id").primaryKey().defaultRandom(),

    companyId: uuid("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),

    sku: text("sku").notNull(),
    barcode: text("barcode"),

    name: text("name").notNull(),
    description: text("description"),

    categoryId: uuid("category_id").references(() => categories.id, {
      onDelete: "set null",
    }),

    unitOfMeasureId: uuid("unit_of_measure_id").references(
      () => unitsOfMeasure.id,
      { onDelete: "set null" }
    ),

    hasVariants: boolean("has_variants").notNull().default(false),
    hasLots: boolean("has_lots").notNull().default(false),

    minStock: integer("min_stock").notNull().default(0),
    maxStock: integer("max_stock").notNull().default(0),

    costPriceCents: integer("cost_price_cents").notNull().default(0),
    salePriceCents: integer("sale_price_cents").notNull().default(0),

    imageUrl: text("image_url"),
    isActive: boolean("is_active").notNull().default(true),

    ...timestamps,
  },
  (t) => [
    index("products_company_idx").on(t.companyId),
    index("products_category_idx").on(t.categoryId),
    index("products_unit_of_measure_idx").on(t.unitOfMeasureId),
    uniqueIndex("products_sku_company_unique_idx").on(t.sku, t.companyId),
    unique("products_company_id_id_unique_idx").on(t.companyId, t.id),
    uniqueIndex("products_barcode_company_unique_idx").on(
      t.barcode,
      t.companyId
    ),
  ]
);

export type Product = typeof products.$inferSelect;
export type NewProduct = typeof products.$inferInsert;

export const productCustomFieldDefinitions = pgTable(
  "product_custom_field_definitions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    companyId: uuid("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    fieldType: text("field_type").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    index("product_custom_field_definitions_company_idx").on(t.companyId),
    unique("product_custom_field_definitions_company_id_id_type_unique").on(
      t.companyId,
      t.id,
      t.fieldType
    ),
    check(
      "product_custom_field_definitions_name_check",
      sql`${t.name} = btrim(${t.name}) AND char_length(${t.name}) BETWEEN 1 AND 100`
    ),
    check(
      "product_custom_field_definitions_type_check",
      sql`${t.fieldType} IN ('text', 'number', 'date', 'boolean')`
    ),
  ]
);

export const productCustomFieldValues = pgTable(
  "product_custom_field_values",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    companyId: uuid("company_id").notNull(),
    productId: uuid("product_id").notNull(),
    definitionId: uuid("definition_id").notNull(),
    fieldType: text("field_type").notNull(),
    textValue: text("text_value"),
    numberValue: doublePrecision("number_value"),
    dateValue: date("date_value", { mode: "string" }),
    booleanValue: boolean("boolean_value"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    index("product_custom_field_values_company_idx").on(t.companyId),
    index("product_custom_field_values_company_definition_idx").on(
      t.companyId,
      t.definitionId
    ),
    unique("product_custom_field_values_product_definition_unique").on(
      t.productId,
      t.definitionId
    ),
    check(
      "product_custom_field_values_type_check",
      sql`${t.fieldType} IN ('text', 'number', 'date', 'boolean')`
    ),
    check(
      "product_custom_field_values_date_range_check",
      sql`${t.dateValue} IS NULL OR ${t.dateValue} BETWEEN DATE '0001-01-01' AND DATE '9999-12-31'`
    ),
    check(
      "product_custom_field_values_exactly_one_typed_value",
      sql`(
      (${t.fieldType} = 'text' AND ${t.textValue} IS NOT NULL AND ${t.numberValue} IS NULL AND ${t.dateValue} IS NULL AND ${t.booleanValue} IS NULL)
      OR (${t.fieldType} = 'number' AND ${t.textValue} IS NULL AND ${t.numberValue} IS NOT NULL AND ${t.numberValue} > '-Infinity'::double precision AND ${t.numberValue} < 'Infinity'::double precision AND ${t.dateValue} IS NULL AND ${t.booleanValue} IS NULL)
      OR (${t.fieldType} = 'date' AND ${t.textValue} IS NULL AND ${t.numberValue} IS NULL AND ${t.dateValue} IS NOT NULL AND ${t.booleanValue} IS NULL)
      OR (${t.fieldType} = 'boolean' AND ${t.textValue} IS NULL AND ${t.numberValue} IS NULL AND ${t.dateValue} IS NULL AND ${t.booleanValue} IS NOT NULL)
    )`
    ),
    foreignKey({
      name: "product_custom_field_values_product_tenant_fk",
      columns: [t.companyId, t.productId],
      foreignColumns: [products.companyId, products.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "product_custom_field_values_definition_type_tenant_fk",
      columns: [t.companyId, t.definitionId, t.fieldType],
      foreignColumns: [
        productCustomFieldDefinitions.companyId,
        productCustomFieldDefinitions.id,
        productCustomFieldDefinitions.fieldType,
      ],
    }).onDelete("restrict"),
  ]
);

export const productOptions = pgTable(
  "product_options",
  {
    id: uuid("id").primaryKey().defaultRandom(),

    companyId: uuid("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),

    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),

    name: text("name").notNull(),

    ...timestamps,
  },
  (t) => [
    index("product_options_product_idx").on(t.productId),
    uniqueIndex("product_options_name_product_unique_idx").on(
      t.name,
      t.productId
    ),
  ]
);

export type ProductOption = typeof productOptions.$inferSelect;
export type NewProductOption = typeof productOptions.$inferInsert;

export const productOptionValues = pgTable(
  "product_option_values",
  {
    id: uuid("id").primaryKey().defaultRandom(),

    companyId: uuid("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),

    optionId: uuid("option_id")
      .notNull()
      .references(() => productOptions.id, { onDelete: "cascade" }),

    value: text("value").notNull(),

    ...timestamps,
  },
  (t) => [
    index("product_option_values_option_idx").on(t.optionId),
    uniqueIndex("product_option_values_unique_idx").on(t.value, t.optionId),
  ]
);

export type ProductOptionValue = typeof productOptionValues.$inferSelect;
export type NewProductOptionValue = typeof productOptionValues.$inferInsert;

export const productVariants = pgTable(
  "product_variants",
  {
    id: uuid("id").primaryKey().defaultRandom(),

    companyId: uuid("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),

    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),

    sku: text("sku").notNull(),
    name: text("name").notNull(),

    costPriceCents: integer("cost_price_cents").notNull().default(0),
    salePriceCents: integer("sale_price_cents").notNull().default(0),

    imageUrl: text("image_url"),
    isActive: boolean("is_active").notNull().default(true),

    ...timestamps,
  },
  (t) => [
    index("product_variants_product_idx").on(t.productId),
    uniqueIndex("product_variants_sku_company_unique_idx").on(
      t.sku,
      t.companyId
    ),
  ]
);

export type ProductVariant = typeof productVariants.$inferSelect;
export type NewProductVariant = typeof productVariants.$inferInsert;

export const variantValues = pgTable(
  "variant_values",
  {
    id: uuid("id").primaryKey().defaultRandom(),

    companyId: uuid("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),

    variantId: uuid("variant_id")
      .notNull()
      .references(() => productVariants.id, { onDelete: "cascade" }),

    optionValueId: uuid("option_value_id")
      .notNull()
      .references(() => productOptionValues.id, { onDelete: "cascade" }),
  },
  (t) => [
    index("variant_values_variant_idx").on(t.variantId),
    uniqueIndex("variant_values_unique_idx").on(t.variantId, t.optionValueId),
  ]
);

export type VariantValue = typeof variantValues.$inferSelect;
export type NewVariantValue = typeof variantValues.$inferInsert;

export const productSuppliers = pgTable(
  "product_suppliers",
  {
    id: uuid("id").primaryKey().defaultRandom(),

    companyId: uuid("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),

    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),

    supplierId: uuid("supplier_id")
      .notNull()
      .references(() => suppliers.id, { onDelete: "cascade" }),

    supplierSku: text("supplier_sku"),
    leadTimeDays: integer("lead_time_days"),

    lastPriceCents: integer("last_price_cents"),

    ...timestamps,
  },
  (t) => [
    index("product_suppliers_product_idx").on(t.productId),
    index("product_suppliers_supplier_idx").on(t.supplierId),
    uniqueIndex("product_suppliers_unique_idx").on(t.productId, t.supplierId),
  ]
);

export type ProductSupplier = typeof productSuppliers.$inferSelect;
export type NewProductSupplier = typeof productSuppliers.$inferInsert;

export const warehouses = pgTable(
  "warehouses",
  {
    id: uuid("id").primaryKey().defaultRandom(),

    companyId: uuid("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),

    name: text("name").notNull(),

    address: text("address"),
    district: text("district"),
    province: text("province"),
    department: text("department"),
    country: text("country").default("PE"),

    responsibleUserId: uuid("responsible_user_id").references(() => users.id, {
      onDelete: "set null",
    }),

    isActive: boolean("is_active").default(true).notNull(),
    ...timestamps,
  },
  (t) => [
    index("warehouses_company_idx").on(t.companyId),
    index("warehouses_responsible_user_idx").on(t.responsibleUserId),
    uniqueIndex("warehouses_name_company_unique").on(t.name, t.companyId),
  ]
);

export type Warehouse = typeof warehouses.$inferSelect;
export type NewWarehouse = typeof warehouses.$inferInsert;

export const stock = pgTable(
  "stock",
  {
    id: uuid("id").primaryKey().defaultRandom(),

    companyId: uuid("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),

    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "restrict" }),

    variantId: uuid("variant_id")
      .notNull()
      .references(() => productVariants.id, { onDelete: "restrict" }),

    warehouseId: uuid("warehouse_id")
      .notNull()
      .references(() => warehouses.id, { onDelete: "restrict" }),

    quantity: integer("quantity").notNull().default(0),
    reservedQuantity: integer("reserved_quantity").notNull().default(0),
    kardexSequence: integer("kardex_sequence").notNull().default(0),

    ...timestamps,
  },
  (t) => [
    index("stock_company_idx").on(t.companyId),
    index("stock_product_idx").on(t.productId),
    index("stock_warehouse_idx").on(t.warehouseId),
    uniqueIndex("stock_unique").on(
      t.companyId,
      t.productId,
      t.variantId,
      t.warehouseId
    ),
  ]
);

export const stockAdjustmentRequests = pgTable(
  "stock_adjustment_requests",
  {
    actorUserId: uuid("actor_user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    companyId: uuid("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
    idempotencyKey: uuid("idempotency_key").notNull(),
    payloadHash: text("payload_hash").notNull(),
  },
  (t) => [
    primaryKey({
      name: "stock_adjustment_requests_pkey",
      columns: [t.actorUserId, t.companyId, t.idempotencyKey],
    }),
    index("stock_adjustment_requests_company_idx").on(t.companyId),
  ]
);

export type Stock = typeof stock.$inferSelect;
export type NewStock = typeof stock.$inferInsert;

export const lots = pgTable(
  "lots",
  {
    id: uuid("id").primaryKey().defaultRandom(),

    companyId: uuid("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),

    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "restrict" }),

    variantId: uuid("variant_id")
      .notNull()
      .references(() => productVariants.id, { onDelete: "restrict" }),

    warehouseId: uuid("warehouse_id")
      .notNull()
      .references(() => warehouses.id, { onDelete: "restrict" }),

    lotNumber: text("lot_number").notNull(),

    manufactureDate: timestamp("manufacture_date", { withTimezone: true }),
    expirationDate: timestamp("expiration_date", { withTimezone: true }),

    initialQuantity: integer("initial_quantity").notNull(),
    currentQuantity: integer("current_quantity").notNull(),

    ...timestamps,
  },
  (t) => [
    index("lots_company_idx").on(t.companyId),
    index("lots_product_idx").on(t.productId),
    index("lots_variant_idx").on(t.variantId),
    index("lots_warehouse_idx").on(t.warehouseId),
    index("lots_expiration_idx").on(t.expirationDate),
    uniqueIndex("lots_unique").on(
      t.companyId,
      t.productId,
      t.variantId,
      t.warehouseId,
      t.lotNumber
    ),
  ]
);

export type Lot = typeof lots.$inferSelect;
export type NewLot = typeof lots.$inferInsert;

export const inventoryAlerts = pgTable(
  "inventory_alerts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    companyId: uuid("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    conditionKey: text("condition_key").notNull(),
    type: text("type").notNull(),
    productId: uuid("product_id").references(() => products.id, {
      onDelete: "cascade",
    }),
    lotId: uuid("lot_id").references(() => lots.id, { onDelete: "cascade" }),
    quantity: integer("quantity"),
    minStock: integer("min_stock"),
    isActive: boolean("is_active").notNull().default(true),
    lastTriggeredAt: timestamp("last_triggered_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("inventory_alerts_company_condition_unique_idx").on(
      t.companyId,
      t.conditionKey
    ),
    unique("inventory_alerts_id_company_unique").on(t.id, t.companyId),
    index("inventory_alerts_company_active_idx").on(t.companyId, t.isActive),
    index("inventory_alerts_product_idx").on(t.productId),
    index("inventory_alerts_lot_idx").on(t.lotId),
  ]
);

export type InventoryAlert = typeof inventoryAlerts.$inferSelect;
export type NewInventoryAlert = typeof inventoryAlerts.$inferInsert;

export const inventoryAlertReads = pgTable(
  "inventory_alert_reads",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    companyId: uuid("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    alertId: uuid("alert_id").notNull(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    readAt: timestamp("read_at", { withTimezone: true }).defaultNow().notNull(),
    ...timestamps,
  },
  (t) => [
    foreignKey({
      columns: [t.alertId, t.companyId],
      foreignColumns: [inventoryAlerts.id, inventoryAlerts.companyId],
      name: "inventory_alert_reads_alert_company_fk",
    }).onDelete("cascade"),
    uniqueIndex("inventory_alert_reads_alert_user_unique_idx").on(
      t.alertId,
      t.userId
    ),
    index("inventory_alert_reads_company_user_idx").on(t.companyId, t.userId),
  ]
);

export type InventoryAlertRead = typeof inventoryAlertReads.$inferSelect;
export type NewInventoryAlertRead = typeof inventoryAlertReads.$inferInsert;

export const movements = pgTable(
  "movements",
  {
    id: uuid("id").primaryKey().defaultRandom(),

    companyId: uuid("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),

    type: movementTypeEnum("type").notNull(),
    reason: movementReasonEnum("reason").notNull(),
    referenceNumber: text("reference_number"),
    notes: text("notes"),

    warehouseOriginId: uuid("warehouse_origin_id").references(
      () => warehouses.id,
      { onDelete: "restrict" }
    ),

    warehouseDestinationId: uuid("warehouse_destination_id").references(
      () => warehouses.id,
      { onDelete: "restrict" }
    ),

    responsibleUserId: uuid("responsible_user_id").references(() => users.id, {
      onDelete: "set null",
    }),

    ...timestamps,
  },
  (t) => [
    index("movements_company_idx").on(t.companyId),
    index("movements_type_idx").on(t.type),
    index("movements_reason_idx").on(t.reason),
    index("movements_created_at_idx").on(t.createdAt),
    index("movements_company_created_at_idx").on(t.companyId, t.createdAt),
    unique("movements_company_id_id_unique_idx").on(t.companyId, t.id),
    index("movements_user_idx").on(t.responsibleUserId),
    index("movements_origin_idx").on(t.warehouseOriginId),
    index("movements_destination_idx").on(t.warehouseDestinationId),
    uniqueIndex("movements_reference_company_unique_idx").on(
      t.referenceNumber,
      t.companyId
    ),
  ]
);

export type Movement = typeof movements.$inferSelect;
export type NewMovement = typeof movements.$inferInsert;

export const movementRequests = pgTable(
  "movement_requests",
  {
    actorUserId: uuid("actor_user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    companyId: uuid("company_id").notNull(),
    idempotencyKey: uuid("idempotency_key").notNull(),
    movementId: uuid("movement_id").notNull(),
    payloadHash: text("payload_hash").notNull(),
  },
  (t) => [
    primaryKey({
      name: "movement_requests_pkey",
      columns: [t.actorUserId, t.companyId, t.idempotencyKey],
    }),
    unique("movement_requests_movement_unique").on(t.companyId, t.movementId),
    foreignKey({
      name: "movement_requests_movement_tenant_fk",
      columns: [t.companyId, t.movementId],
      foreignColumns: [movements.companyId, movements.id],
    }).onDelete("cascade"),
  ]
);

export const movementItems = pgTable(
  "movement_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),

    companyId: uuid("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),

    movementId: uuid("movement_id")
      .notNull()
      .references(() => movements.id, { onDelete: "restrict" }),

    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "restrict" }),

    variantId: uuid("variant_id")
      .notNull()
      .references(() => productVariants.id, { onDelete: "restrict" }),

    lotId: uuid("lot_id").references(() => lots.id, {
      onDelete: "restrict",
    }),

    quantity: integer("quantity").notNull(),

    unitCostCents: integer("unit_cost_cents"),

    ...timestamps,
  },
  (t) => [
    index("movement_items_movement_idx").on(t.movementId),
    index("movement_items_product_idx").on(t.productId),
    index("movement_items_variant_idx").on(t.variantId),
    index("movement_items_lot_idx").on(t.lotId),
  ]
);

export type MovementItem = typeof movementItems.$inferSelect;
export type NewMovementItem = typeof movementItems.$inferInsert;

export const kardex = pgTable(
  "kardex",
  {
    id: uuid("id").primaryKey().defaultRandom(),

    companyId: uuid("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),

    movementId: uuid("movement_id")
      .notNull()
      .references(() => movements.id, { onDelete: "restrict" }),

    movementItemId: uuid("movement_item_id")
      .notNull()
      .references(() => movementItems.id, { onDelete: "restrict" }),

    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "restrict" }),

    variantId: uuid("variant_id")
      .notNull()
      .references(() => productVariants.id, { onDelete: "restrict" }),

    warehouseId: uuid("warehouse_id")
      .notNull()
      .references(() => warehouses.id, { onDelete: "restrict" }),

    lotId: uuid("lot_id").references(() => lots.id, {
      onDelete: "restrict",
    }),

    type: movementTypeEnum("type").notNull(),
    reason: movementReasonEnum("reason").notNull(),
    sequence: integer("sequence"),

    entryQuantity: integer("entry_quantity").notNull().default(0),
    exitQuantity: integer("exit_quantity").notNull().default(0),
    balanceQuantity: integer("balance_quantity").notNull(),

    unitCostCents: integer("unit_cost_cents").notNull().default(0),
    totalCostCents: bigint("total_cost_cents", { mode: "bigint" })
      .notNull()
      .default(sql`0`),
    balanceValueCents: bigint("balance_value_cents", { mode: "bigint" })
      .notNull()
      .default(sql`0`),

    ...timestamps,
  },
  (t) => [
    index("kardex_company_idx").on(t.companyId),
    index("kardex_product_idx").on(t.productId),
    index("kardex_variant_idx").on(t.variantId),
    index("kardex_warehouse_idx").on(t.warehouseId),
    index("kardex_lot_idx").on(t.lotId),
    index("kardex_movement_idx").on(t.movementId),
    index("kardex_created_at_idx").on(t.createdAt),
    index("kardex_lookup_idx").on(
      t.companyId,
      t.productId,
      t.variantId,
      t.warehouseId,
      t.createdAt
    ),
    index("kardex_movement_item_idx").on(t.movementItemId),
    uniqueIndex("kardex_inventory_sequence_unique_idx")
      .on(t.companyId, t.productId, t.variantId, t.warehouseId, t.sequence)
      .where(sql`${t.sequence} IS NOT NULL`),
  ]
);

export type Kardex = typeof kardex.$inferSelect;
export type NewKardex = typeof kardex.$inferInsert;

export const purchaseOrders = pgTable(
  "purchase_orders",
  {
    id: uuid("id").primaryKey().defaultRandom(),

    companyId: uuid("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),

    supplierId: uuid("supplier_id")
      .notNull()
      .references(() => suppliers.id, { onDelete: "restrict" }),

    warehouseId: uuid("warehouse_id").references(() => warehouses.id, {
      onDelete: "set null",
    }),

    number: text("number").notNull(),

    status: purchaseOrderStatusEnum("status")
      .notNull()
      .default(PurchaseOrderStatus.DRAFT),

    expectedDate: timestamp("expected_date", { withTimezone: true }),

    notes: text("notes"),

    createdById: uuid("created_by_id").references(() => users.id, {
      onDelete: "set null",
    }),

    ...timestamps,
  },
  (t) => [
    index("purchase_orders_company_idx").on(t.companyId),
    index("purchase_orders_supplier_idx").on(t.supplierId),
    index("purchase_orders_warehouse_idx").on(t.warehouseId),
    index("purchase_orders_status_idx").on(t.status),
    index("purchase_orders_created_by_idx").on(t.createdById),
    unique("purchase_orders_company_id_id_unique_idx").on(t.companyId, t.id),
    uniqueIndex("purchase_orders_number_company_unique").on(
      t.number,
      t.companyId
    ),
  ]
);

export type PurchaseOrder = typeof purchaseOrders.$inferSelect;
export type NewPurchaseOrder = typeof purchaseOrders.$inferInsert;

export const purchaseOrderRequests = pgTable(
  "purchase_order_requests",
  {
    actorUserId: uuid("actor_user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    companyId: uuid("company_id").notNull(),
    idempotencyKey: uuid("idempotency_key").notNull(),
    purchaseOrderId: uuid("purchase_order_id").notNull(),
    payloadHash: text("payload_hash").notNull(),
  },
  (t) => [
    primaryKey({
      name: "purchase_order_requests_pkey",
      columns: [t.actorUserId, t.companyId, t.idempotencyKey],
    }),
    unique("purchase_order_requests_order_unique").on(t.companyId, t.purchaseOrderId),
    foreignKey({
      name: "purchase_order_requests_order_tenant_fk",
      columns: [t.companyId, t.purchaseOrderId],
      foreignColumns: [purchaseOrders.companyId, purchaseOrders.id],
    }).onDelete("cascade"),
  ]
);

export const purchaseOrderCounters = pgTable(
  "purchase_order_counters",
  {
    companyId: uuid("company_id")
      .primaryKey()
      .references(() => companies.id, { onDelete: "cascade" }),
    lastNumber: bigint("last_number", { mode: "bigint" }).notNull(),
  },
  (t) => [check("purchase_order_counters_positive_check", sql`${t.lastNumber} > 0`)]
);

export const purchaseOrderItems = pgTable(
  "purchase_order_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),

    companyId: uuid("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),

    purchaseOrderId: uuid("purchase_order_id")
      .notNull()
      .references(() => purchaseOrders.id, { onDelete: "cascade" }),

    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "restrict" }),

    variantId: uuid("variant_id").references(() => productVariants.id, {
      onDelete: "restrict",
    }),

    orderedQuantity: integer("ordered_quantity").notNull(),

    receivedQuantity: integer("received_quantity").notNull().default(0),

    unitCostCents: integer("unit_cost_cents").notNull().default(0),

    ...timestamps,
  },
  (t) => [
    index("purchase_order_items_order_idx").on(t.purchaseOrderId),
    index("purchase_order_items_product_idx").on(t.productId),
    index("purchase_order_items_variant_idx").on(t.variantId),
  ]
);

export type PurchaseOrderItem = typeof purchaseOrderItems.$inferSelect;
export type NewPurchaseOrderItem = typeof purchaseOrderItems.$inferInsert;

export const purchaseOrderReceipts = pgTable(
  "purchase_order_receipts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    companyId: uuid("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    purchaseOrderId: uuid("purchase_order_id")
      .notNull()
      .references(() => purchaseOrders.id, { onDelete: "restrict" }),
    idempotencyKey: text("idempotency_key").notNull(),
    movementId: uuid("movement_id")
      .notNull()
      .references(() => movements.id, { onDelete: "restrict" }),
    receivedById: uuid("received_by_id").references(() => users.id, {
      onDelete: "set null",
    }),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("purchase_order_receipts_company_key_unique").on(
      t.companyId,
      t.idempotencyKey
    ),
    index("purchase_order_receipts_order_idx").on(t.purchaseOrderId),
  ]
);
export type PurchaseOrderReceipt = typeof purchaseOrderReceipts.$inferSelect;

export const purchaseOrderReceiptItems = pgTable(
  "purchase_order_receipt_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    companyId: uuid("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    receiptId: uuid("receipt_id")
      .notNull()
      .references(() => purchaseOrderReceipts.id, { onDelete: "cascade" }),
    purchaseOrderItemId: uuid("purchase_order_item_id")
      .notNull()
      .references(() => purchaseOrderItems.id, { onDelete: "restrict" }),
    quantity: integer("quantity").notNull(),
    lotId: uuid("lot_id").references(() => lots.id, { onDelete: "restrict" }),
    ...timestamps,
  },
  (t) => [index("purchase_order_receipt_items_receipt_idx").on(t.receiptId)]
);
export type PurchaseOrderReceiptItem =
  typeof purchaseOrderReceiptItems.$inferSelect;

export const attachments = pgTable(
  "attachments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    companyId: uuid("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "restrict" }),
    productId: uuid("product_id"),
    supplierId: uuid("supplier_id"),
    movementId: uuid("movement_id"),
    purchaseOrderId: uuid("purchase_order_id"),
    bucketName: text("bucket_name").notNull(),
    objectKey: text("object_key").notNull(),
    fileName: text("file_name").notNull(),
    mimeType: text("mime_type").notNull(),
    sizeBytes: integer("size_bytes").notNull(),
    status: text("status").notNull().default("pending"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    unique("attachments_bucket_object_unique").on(t.bucketName, t.objectKey),
    index("attachments_company_created_at_idx").on(t.companyId, t.createdAt),
    check(
      "attachments_exactly_one_owner_check",
      sql`num_nonnulls(${t.productId}, ${t.supplierId}, ${t.movementId}, ${t.purchaseOrderId}) = 1`
    ),
    check(
      "attachments_bucket_name_check",
      sql`${t.bucketName} = btrim(${t.bucketName}) AND ${t.bucketName} <> ''`
    ),
    check(
      "attachments_mime_type_check",
      sql`${t.mimeType} IN ('application/pdf', 'image/png', 'image/jpeg')`
    ),
    check(
      "attachments_size_bytes_check",
      sql`${t.sizeBytes} BETWEEN 1 AND 10485760`
    ),
    check("attachments_status_check", sql`${t.status} IN ('pending', 'ready')`),
    foreignKey({
      name: "attachments_product_tenant_fk",
      columns: [t.companyId, t.productId],
      foreignColumns: [products.companyId, products.id],
    }).onDelete("restrict"),
    foreignKey({
      name: "attachments_supplier_tenant_fk",
      columns: [t.companyId, t.supplierId],
      foreignColumns: [suppliers.companyId, suppliers.id],
    }).onDelete("restrict"),
    foreignKey({
      name: "attachments_movement_tenant_fk",
      columns: [t.companyId, t.movementId],
      foreignColumns: [movements.companyId, movements.id],
    }).onDelete("restrict"),
    foreignKey({
      name: "attachments_purchase_order_tenant_fk",
      columns: [t.companyId, t.purchaseOrderId],
      foreignColumns: [purchaseOrders.companyId, purchaseOrders.id],
    }).onDelete("restrict"),
  ]
);
export type Attachment = typeof attachments.$inferSelect;
export type NewAttachment = typeof attachments.$inferInsert;

export const attachmentObjectCleanupQueue = pgTable(
  "attachment_object_cleanup_queue",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    bucketName: text("bucket_name").notNull(),
    objectKey: text("object_key").notNull(),
    availableAt: timestamp("available_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    attempts: integer("attempts").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    unique("attachment_cleanup_bucket_object_unique").on(
      t.bucketName,
      t.objectKey
    ),
    index("attachment_object_cleanup_due_idx").on(t.availableAt, t.id),
    check(
      "attachment_cleanup_bucket_name_check",
      sql`${t.bucketName} = btrim(${t.bucketName}) AND ${t.bucketName} <> ''`
    ),
    check("attachment_cleanup_attempts_check", sql`${t.attempts} >= 0`),
  ]
);

export const auditEvents = pgTable(
  "audit_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    companyId: uuid("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "restrict" }),
    actorType: text("actor_type").notNull(),
    actorId: uuid("actor_id"),
    action: text("action").notNull(),
    entityType: text("entity_type").notNull(),
    entityId: uuid("entity_id").notNull(),
    beforeData: jsonb("before_data"),
    afterData: jsonb("after_data"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    check(
      "audit_events_explicit_actor_check",
      sql`(${t.actorType} = 'user' AND ${t.actorId} IS NOT NULL) OR (${t.actorType} = 'system' AND ${t.actorId} IS NULL)`
    ),
    check(
      "audit_events_has_snapshot_check",
      sql`${t.beforeData} IS NOT NULL OR ${t.afterData} IS NOT NULL`
    ),
    check(
      "audit_events_action_check",
      sql`${t.action} IN ('create', 'update', 'delete')`
    ),
    check(
      "audit_events_entity_type_check",
      sql`${t.entityType} IN ('products', 'companies', 'memberships', 'movements', 'stock')`
    ),
    index("audit_events_company_created_id_idx").on(
      t.companyId,
      t.createdAt,
      t.id
    ),
  ]
);
