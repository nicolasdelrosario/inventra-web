BEGIN;
SET LOCAL lock_timeout = '5s';

ALTER TABLE public.kardex
  ALTER COLUMN total_cost_cents TYPE bigint,
  ALTER COLUMN balance_value_cents TYPE bigint;

COMMIT;
