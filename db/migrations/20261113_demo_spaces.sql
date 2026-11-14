BEGIN;
SET LOCAL lock_timeout = '5s';

CREATE TABLE public.demo_spaces (
  company_id uuid PRIMARY KEY REFERENCES public.companies (id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX demo_spaces_expires_idx ON public.demo_spaces (expires_at);

CREATE TABLE public.demo_creation_rate_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ip_hash text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX demo_creation_rate_events_ip_created_idx
  ON public.demo_creation_rate_events (ip_hash, created_at);
CREATE INDEX demo_creation_rate_events_created_idx
  ON public.demo_creation_rate_events (created_at);

COMMENT ON TABLE public.demo_spaces IS
  'Explicit marker and expiration for synthetic public demo tenants.';
COMMENT ON TABLE public.demo_creation_rate_events IS
  'Short-lived creation-rate events keyed by an HMAC of a trusted client IP.';

COMMIT;
