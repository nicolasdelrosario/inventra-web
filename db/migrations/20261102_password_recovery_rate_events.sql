BEGIN;
SET LOCAL lock_timeout = '5s';

CREATE TABLE "password_recovery_rate_events" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "key" text NOT NULL,
  "created_at" timestamptz DEFAULT now() NOT NULL
);

CREATE INDEX "password_recovery_rate_events_created_idx"
  ON "password_recovery_rate_events" ("created_at");
CREATE INDEX "password_recovery_rate_events_key_created_idx"
  ON "password_recovery_rate_events" ("key", "created_at");

COMMIT;
