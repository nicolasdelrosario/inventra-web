CREATE TABLE "inventory_alerts" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "company_id" uuid NOT NULL REFERENCES "companies"("id") ON DELETE CASCADE,
  "condition_key" text NOT NULL,
  "type" text NOT NULL,
  "product_id" uuid REFERENCES "products"("id") ON DELETE CASCADE,
  "lot_id" uuid REFERENCES "lots"("id") ON DELETE CASCADE,
  "quantity" integer,
  "min_stock" integer,
  "is_active" boolean DEFAULT true NOT NULL,
  "last_triggered_at" timestamptz DEFAULT now() NOT NULL,
  "resolved_at" timestamptz,
  "created_at" timestamptz DEFAULT now() NOT NULL,
  "updated_at" timestamptz DEFAULT now() NOT NULL,
  "deleted_at" timestamptz
);
CREATE UNIQUE INDEX "inventory_alerts_company_condition_unique_idx" ON "inventory_alerts" ("company_id", "condition_key");
ALTER TABLE "inventory_alerts" ADD CONSTRAINT "inventory_alerts_id_company_unique" UNIQUE ("id", "company_id");
CREATE INDEX "inventory_alerts_company_active_idx" ON "inventory_alerts" ("company_id", "is_active");
CREATE INDEX "inventory_alerts_product_idx" ON "inventory_alerts" ("product_id");
CREATE INDEX "inventory_alerts_lot_idx" ON "inventory_alerts" ("lot_id");

CREATE TABLE "inventory_alert_reads" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "company_id" uuid NOT NULL REFERENCES "companies"("id") ON DELETE CASCADE,
  "alert_id" uuid NOT NULL,
  "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "read_at" timestamptz DEFAULT now() NOT NULL,
  "created_at" timestamptz DEFAULT now() NOT NULL,
  "updated_at" timestamptz DEFAULT now() NOT NULL,
  "deleted_at" timestamptz
);
ALTER TABLE "inventory_alert_reads" ADD CONSTRAINT "inventory_alert_reads_alert_company_fk" FOREIGN KEY ("alert_id", "company_id") REFERENCES "inventory_alerts"("id", "company_id") ON DELETE CASCADE;
CREATE UNIQUE INDEX "inventory_alert_reads_alert_user_unique_idx" ON "inventory_alert_reads" ("alert_id", "user_id");
CREATE INDEX "inventory_alert_reads_company_user_idx" ON "inventory_alert_reads" ("company_id", "user_id");
