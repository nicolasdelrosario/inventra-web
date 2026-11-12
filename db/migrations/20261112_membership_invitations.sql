BEGIN;
SET LOCAL lock_timeout = '5s';

CREATE TABLE public.membership_invitations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies (id) ON DELETE CASCADE,
  email text NOT NULL CHECK (email = lower(btrim(email))),
  role public.role NOT NULL CHECK (role <> 'super_admin'),
  token_hash text NOT NULL UNIQUE,
  invited_by_user_id uuid REFERENCES public.users (id) ON DELETE SET NULL,
  expires_at timestamptz NOT NULL,
  accepted_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX membership_invitations_company_created_idx
  ON public.membership_invitations (company_id, created_at);
CREATE INDEX membership_invitations_expires_idx
  ON public.membership_invitations (expires_at);
CREATE UNIQUE INDEX membership_invitations_pending_company_email_unique_idx
  ON public.membership_invitations (company_id, email)
  WHERE accepted_at IS NULL AND revoked_at IS NULL;

COMMENT ON TABLE public.membership_invitations IS
  'Single-use, time-limited invitations scoped to one company. Only a token hash is stored; never log or expose it.';

COMMIT;
