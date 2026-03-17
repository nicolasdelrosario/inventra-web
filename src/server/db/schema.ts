import { pgTable, uuid, text, boolean, timestamp } from "drizzle-orm/pg-core";

const timestamps = {
  updatedAt: timestamp("updated_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
};

export const usuarios = pgTable("usuarios", {
  id: uuid("id").primaryKey().defaultRandom(),

  name: text("name").notNull(),
  firstLastName: text("first_last_name").notNull(),
  secondLastName: text("second_last_name").notNull(),

  email: text("email").unique().notNull(),
  password: text("password").notNull(),

  isActive: boolean("is_active").default(true).notNull(),

  resetPasswordToken: text("reset_password_token"),
  resetPasswordExpires: timestamp("reset_password_expires", {
    withTimezone: true,
  }),

  ...timestamps,
});
