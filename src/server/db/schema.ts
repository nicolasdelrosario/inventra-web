import {
  AnyPgColumn,
  boolean,
  index,
  pgEnum,
  pgTable,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

import { USER_ROLES, UserRole } from "@/core/constants";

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

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),

  name: text("name").notNull(),
  paternalLastName: text("paternal_last_name").notNull(),
  maternalLastName: text("maternal_last_name").notNull(),
  avatar: text("avatar"),

  email: text("email").unique().notNull(),
  password: text("password").notNull(),

  isActive: boolean("is_active").default(true).notNull(),

  resetPasswordToken: text("reset_password_token"),
  resetPasswordExpires: timestamp("reset_password_expires", {
    withTimezone: true,
  }),

  ...timestamps,
});

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;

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
      .references(() => companies.id, {
        onDelete: "cascade",
      }),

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

export const suppliers = pgTable("suppliers", {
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
    .references(() => companies.id, {
      onDelete: "cascade",
    }),

  isActive: boolean("is_active").default(true).notNull(),

  ...timestamps,
});

export type Supplier = typeof suppliers.$inferSelect;
export type NewSupplier = typeof suppliers.$inferInsert;
