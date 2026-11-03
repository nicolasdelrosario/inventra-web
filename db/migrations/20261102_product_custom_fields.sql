BEGIN;
SET LOCAL lock_timeout = '5s';

-- Shared with the private-attachments migration; IF NOT EXISTS permits either rollout order.
-- The composite FK below still requires a unique (company_id, id) target and fails if this name is incompatible.
CREATE UNIQUE INDEX IF NOT EXISTS products_company_id_id_unique_idx
  ON public.products (company_id, id);

CREATE TABLE public.product_custom_field_definitions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  name text NOT NULL,
  field_type text NOT NULL CHECK (field_type IN ('text', 'number', 'date', 'boolean')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT product_custom_field_definitions_name_check
    CHECK (name = btrim(name) AND char_length(name) BETWEEN 1 AND 100),
  CONSTRAINT product_custom_field_definitions_company_id_id_type_unique
    UNIQUE (company_id, id, field_type)
);

CREATE INDEX product_custom_field_definitions_company_idx
  ON public.product_custom_field_definitions (company_id);

CREATE FUNCTION public.prevent_product_custom_field_type_change()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.field_type IS DISTINCT FROM OLD.field_type THEN
    RAISE EXCEPTION 'Product custom field type cannot be changed';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER product_custom_field_type_immutable
  BEFORE UPDATE OF field_type ON public.product_custom_field_definitions
  FOR EACH ROW EXECUTE FUNCTION public.prevent_product_custom_field_type_change();

CREATE TABLE public.product_custom_field_values (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL,
  product_id uuid NOT NULL,
  definition_id uuid NOT NULL,
  field_type text NOT NULL CHECK (field_type IN ('text', 'number', 'date', 'boolean')),
  text_value text,
  number_value double precision,
  date_value date,
  boolean_value boolean,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT product_custom_field_values_date_range_check
    CHECK (date_value IS NULL OR date_value BETWEEN DATE '0001-01-01' AND DATE '9999-12-31'),
  CONSTRAINT product_custom_field_values_exactly_one_typed_value CHECK (
    (field_type = 'text' AND text_value IS NOT NULL AND number_value IS NULL AND date_value IS NULL AND boolean_value IS NULL)
    OR (field_type = 'number' AND text_value IS NULL AND number_value IS NOT NULL AND number_value > '-Infinity'::double precision AND number_value < 'Infinity'::double precision AND date_value IS NULL AND boolean_value IS NULL)
    OR (field_type = 'date' AND text_value IS NULL AND number_value IS NULL AND date_value IS NOT NULL AND boolean_value IS NULL)
    OR (field_type = 'boolean' AND text_value IS NULL AND number_value IS NULL AND date_value IS NULL AND boolean_value IS NOT NULL)
  ),
  CONSTRAINT product_custom_field_values_product_tenant_fk
    FOREIGN KEY (company_id, product_id)
    REFERENCES public.products (company_id, id) ON DELETE CASCADE,
  CONSTRAINT product_custom_field_values_definition_type_tenant_fk
    FOREIGN KEY (company_id, definition_id, field_type)
    REFERENCES public.product_custom_field_definitions (company_id, id, field_type) ON DELETE RESTRICT,
  CONSTRAINT product_custom_field_values_product_definition_unique
    UNIQUE (product_id, definition_id)
);

CREATE INDEX product_custom_field_values_company_idx
  ON public.product_custom_field_values (company_id);

CREATE INDEX product_custom_field_values_company_definition_idx
  ON public.product_custom_field_values (company_id, definition_id);

COMMIT;
