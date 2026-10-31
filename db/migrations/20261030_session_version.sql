SET lock_timeout = '5s';

DO $$
DECLARE
  column_type text;
  column_not_null boolean;
  column_default text;
BEGIN
  SELECT c.data_type, c.is_nullable = 'NO', c.column_default
    INTO column_type, column_not_null, column_default
    FROM information_schema.columns AS c
   WHERE c.table_schema = 'public'
     AND c.table_name = 'users'
     AND c.column_name = 'session_version';

  IF NOT FOUND THEN
    ALTER TABLE public.users
      ADD COLUMN session_version integer NOT NULL DEFAULT 0;
  ELSIF column_type <> 'integer'
     OR NOT column_not_null
     OR column_default IS NULL
     OR column_default !~ '^0(::integer)?$' THEN
    RAISE EXCEPTION 'public.users.session_version exists with incompatible type, nullability, or default';
  END IF;
END $$;

RESET lock_timeout;
