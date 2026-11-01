CREATE TABLE "purchase_order_receipts" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "company_id" uuid NOT NULL REFERENCES "companies"("id") ON DELETE CASCADE,
  "purchase_order_id" uuid NOT NULL REFERENCES "purchase_orders"("id") ON DELETE RESTRICT,
  "idempotency_key" text NOT NULL,
  "movement_id" uuid NOT NULL REFERENCES "movements"("id") ON DELETE RESTRICT,
  "received_by_id" uuid REFERENCES "users"("id") ON DELETE SET NULL,
  "created_at" timestamptz DEFAULT now() NOT NULL,
  "updated_at" timestamptz DEFAULT now() NOT NULL,
  "deleted_at" timestamptz
);
CREATE UNIQUE INDEX "purchase_order_receipts_company_key_unique" ON "purchase_order_receipts" ("company_id", "idempotency_key");
CREATE INDEX "purchase_order_receipts_order_idx" ON "purchase_order_receipts" ("purchase_order_id");

CREATE TABLE "purchase_order_receipt_items" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "company_id" uuid NOT NULL REFERENCES "companies"("id") ON DELETE CASCADE,
  "receipt_id" uuid NOT NULL REFERENCES "purchase_order_receipts"("id") ON DELETE CASCADE,
  "purchase_order_item_id" uuid NOT NULL REFERENCES "purchase_order_items"("id") ON DELETE RESTRICT,
  "quantity" integer NOT NULL,
  "lot_id" uuid REFERENCES "lots"("id") ON DELETE RESTRICT,
  "created_at" timestamptz DEFAULT now() NOT NULL,
  "updated_at" timestamptz DEFAULT now() NOT NULL,
  "deleted_at" timestamptz
);
CREATE INDEX "purchase_order_receipt_items_receipt_idx" ON "purchase_order_receipt_items" ("receipt_id");
