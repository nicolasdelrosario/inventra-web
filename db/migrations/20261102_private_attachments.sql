BEGIN;
SET LOCAL lock_timeout = '5s';

-- Composite targets enforce that every attachment owner belongs to its tenant.
-- products_company_id_id_unique_idx is also created by
-- 20261102_product_custom_fields.sql; IF NOT EXISTS supports either rollout order.
CREATE UNIQUE INDEX IF NOT EXISTS products_company_id_id_unique_idx
  ON public.products (company_id, id);

CREATE UNIQUE INDEX suppliers_company_id_id_unique_idx
  ON public.suppliers (company_id, id);

CREATE UNIQUE INDEX movements_company_id_id_unique_idx
  ON public.movements (company_id, id);

CREATE UNIQUE INDEX purchase_orders_company_id_id_unique_idx
  ON public.purchase_orders (company_id, id);

CREATE TABLE public.attachments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL,
  product_id uuid,
  supplier_id uuid,
  movement_id uuid,
  purchase_order_id uuid,
  bucket_name text NOT NULL CHECK (bucket_name = btrim(bucket_name) AND bucket_name <> ''),
  object_key text NOT NULL,
  file_name text NOT NULL,
  mime_type text NOT NULL CHECK (mime_type IN ('application/pdf', 'image/png', 'image/jpeg')),
  size_bytes integer NOT NULL CHECK (size_bytes BETWEEN 1 AND 10485760),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'ready')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT attachments_bucket_object_unique UNIQUE (bucket_name, object_key),
  CONSTRAINT attachments_company_fk
    FOREIGN KEY (company_id) REFERENCES public.companies (id) ON DELETE RESTRICT,
  CONSTRAINT attachments_exactly_one_owner_check
    CHECK (num_nonnulls(product_id, supplier_id, movement_id, purchase_order_id) = 1),
  CONSTRAINT attachments_product_tenant_fk
    FOREIGN KEY (company_id, product_id)
    REFERENCES public.products (company_id, id) ON DELETE RESTRICT,
  CONSTRAINT attachments_supplier_tenant_fk
    FOREIGN KEY (company_id, supplier_id)
    REFERENCES public.suppliers (company_id, id) ON DELETE RESTRICT,
  CONSTRAINT attachments_movement_tenant_fk
    FOREIGN KEY (company_id, movement_id)
    REFERENCES public.movements (company_id, id) ON DELETE RESTRICT,
  CONSTRAINT attachments_purchase_order_tenant_fk
    FOREIGN KEY (company_id, purchase_order_id)
    REFERENCES public.purchase_orders (company_id, id) ON DELETE RESTRICT
);

CREATE INDEX attachments_company_created_at_idx
  ON public.attachments (company_id, created_at);

-- Keep this queue independent of tenant/owner rows so object deletion can still
-- be retried after application metadata or its owning entity is removed.
CREATE TABLE public.attachment_object_cleanup_queue (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  bucket_name text NOT NULL CHECK (bucket_name = btrim(bucket_name) AND bucket_name <> ''),
  object_key text NOT NULL,
  available_at timestamptz NOT NULL DEFAULT now(),
  attempts integer NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT attachment_object_cleanup_bucket_object_unique UNIQUE (bucket_name, object_key)
);

CREATE INDEX attachment_object_cleanup_due_idx
  ON public.attachment_object_cleanup_queue (available_at, id);

CREATE FUNCTION public.prevent_attachment_bucket_name_change()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.bucket_name IS DISTINCT FROM OLD.bucket_name THEN
    RAISE EXCEPTION 'Attachment bucket name is immutable';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER attachments_bucket_name_immutable
  BEFORE UPDATE OF bucket_name ON public.attachments
  FOR EACH ROW EXECUTE FUNCTION public.prevent_attachment_bucket_name_change();

CREATE TRIGGER attachment_cleanup_bucket_name_immutable
  BEFORE UPDATE OF bucket_name ON public.attachment_object_cleanup_queue
  FOR EACH ROW EXECUTE FUNCTION public.prevent_attachment_bucket_name_change();

COMMENT ON COLUMN public.attachments.bucket_name IS
  'Immutable private-storage bucket identity; deployment endpoint and credentials must remain compatible with this bucket. Never expose this value to clients or store credentials/URLs here.';
COMMENT ON COLUMN public.attachments.object_key IS
  'Opaque, unpredictable private object key; never a public URL or credential.';
COMMENT ON COLUMN public.attachments.status IS
  'pending until the private object is fully stored and verified; only ready attachments are downloadable.';
COMMENT ON TABLE public.attachment_object_cleanup_queue IS
  'Internal durable retries for private object deletion; keep independent of tenant and owner rows and remove entries only after confirmed deletion. Never expose bucket or key to clients.';
COMMENT ON COLUMN public.attachment_object_cleanup_queue.bucket_name IS
  'Immutable bucket identity needed for safe retries; deployment endpoint and credentials must remain compatible. Never store credentials or URLs here.';
COMMENT ON COLUMN public.attachment_object_cleanup_queue.available_at IS
  'Earliest retry time; reconcile stale pending uploads conservatively and enqueue confirmed orphan objects for cleanup.';

COMMIT;
