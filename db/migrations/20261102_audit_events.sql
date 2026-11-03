BEGIN;
SET LOCAL lock_timeout = '5s';

CREATE TABLE public.audit_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL
    REFERENCES public.companies(id) ON DELETE RESTRICT,
  actor_type text NOT NULL CHECK (actor_type IN ('user', 'system')),
  actor_id uuid,
  action text NOT NULL CHECK (action IN ('create', 'update', 'delete')),
  entity_type text NOT NULL
    CHECK (entity_type IN ('products', 'companies', 'memberships', 'movements')),
  entity_id uuid NOT NULL,
  before_data jsonb,
  after_data jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT audit_events_explicit_actor_check CHECK (
    (actor_type = 'user' AND actor_id IS NOT NULL)
    OR (actor_type = 'system' AND actor_id IS NULL)
  ),
  CONSTRAINT audit_events_has_snapshot_check CHECK (
    before_data IS NOT NULL OR after_data IS NOT NULL
  )
);

CREATE INDEX audit_events_company_created_id_idx
  ON public.audit_events (company_id, created_at DESC, id DESC);

COMMENT ON TABLE public.audit_events IS
  'Configure the runtime application role with SELECT and INSERT only; do not grant UPDATE, DELETE, or TRUNCATE. No automatic purge is defined; any retention policy requires approval.';
COMMENT ON COLUMN public.audit_events.action IS
  'Shared audit-service action contract: create, update, delete.';
COMMENT ON COLUMN public.audit_events.before_data IS
  'Application must persist only validated, allowlisted fields; never full rows or request bodies.';
COMMENT ON COLUMN public.audit_events.after_data IS
  'Application must persist only validated, allowlisted fields; never full rows or request bodies.';

COMMIT;
