BEGIN;
SET LOCAL lock_timeout = '5s';

ALTER TABLE public.audit_events
  DROP CONSTRAINT audit_events_entity_type_check,
  ADD CONSTRAINT audit_events_entity_type_check
    CHECK (entity_type IN ('products', 'companies', 'memberships', 'movements', 'stock'));

COMMIT;
