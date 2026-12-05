BEGIN;
SET LOCAL lock_timeout = '5s';

CREATE TABLE public.stock_adjustment_requests (
  actor_user_id uuid NOT NULL,
  company_id uuid NOT NULL,
  idempotency_key uuid NOT NULL,
  payload_hash text NOT NULL,
  CONSTRAINT stock_adjustment_requests_pkey PRIMARY KEY (actor_user_id, company_id, idempotency_key),
  CONSTRAINT stock_adjustment_requests_actor_user_id_users_id_fk FOREIGN KEY (actor_user_id)
    REFERENCES public.users (id) ON DELETE CASCADE,
  CONSTRAINT stock_adjustment_requests_company_id_companies_id_fk FOREIGN KEY (company_id)
    REFERENCES public.companies (id) ON DELETE CASCADE
);

CREATE INDEX stock_adjustment_requests_company_idx ON public.stock_adjustment_requests (company_id);

COMMIT;
