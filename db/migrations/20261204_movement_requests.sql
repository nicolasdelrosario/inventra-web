BEGIN;
SET LOCAL lock_timeout = '5s';

CREATE TABLE public.movement_requests (
  actor_user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  company_id uuid NOT NULL,
  idempotency_key uuid NOT NULL,
  movement_id uuid NOT NULL,
  payload_hash text NOT NULL,
  CONSTRAINT movement_requests_pkey PRIMARY KEY (actor_user_id, company_id, idempotency_key),
  CONSTRAINT movement_requests_movement_unique UNIQUE (company_id, movement_id),
  CONSTRAINT movement_requests_movement_tenant_fk FOREIGN KEY (company_id, movement_id)
    REFERENCES public.movements (company_id, id) ON DELETE CASCADE
);

COMMIT;
