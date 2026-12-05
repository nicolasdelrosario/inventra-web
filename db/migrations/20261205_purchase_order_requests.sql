BEGIN;
SET LOCAL lock_timeout = '5s';

CREATE TABLE public.purchase_order_requests (
  actor_user_id uuid NOT NULL,
  company_id uuid NOT NULL,
  idempotency_key uuid NOT NULL,
  purchase_order_id uuid NOT NULL,
  payload_hash text NOT NULL,
  CONSTRAINT purchase_order_requests_pkey PRIMARY KEY (actor_user_id, company_id, idempotency_key),
  CONSTRAINT purchase_order_requests_actor_user_id_users_id_fk FOREIGN KEY (actor_user_id)
    REFERENCES public.users (id) ON DELETE CASCADE,
  CONSTRAINT purchase_order_requests_order_unique UNIQUE (company_id, purchase_order_id),
  CONSTRAINT purchase_order_requests_order_tenant_fk FOREIGN KEY (company_id, purchase_order_id)
    REFERENCES public.purchase_orders (company_id, id) ON DELETE CASCADE
);

COMMIT;
