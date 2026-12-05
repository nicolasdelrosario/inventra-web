BEGIN;
SET LOCAL lock_timeout = '5s';

CREATE TABLE public.purchase_order_counters (
  company_id uuid PRIMARY KEY,
  last_number bigint NOT NULL,
  CONSTRAINT purchase_order_counters_positive_check CHECK (last_number > 0),
  CONSTRAINT purchase_order_counters_company_id_companies_id_fk
    FOREIGN KEY (company_id) REFERENCES public.companies(id) ON DELETE CASCADE
);

WITH existing_numbers AS (
  SELECT company_id, CASE WHEN number ~ '^PO-[0-9]{1,19}$'
    THEN substring(number FROM 4)::numeric
  END AS order_number
  FROM public.purchase_orders
)
INSERT INTO public.purchase_order_counters (company_id, last_number)
SELECT company_id, max(order_number)::bigint
FROM existing_numbers
WHERE order_number BETWEEN 1 AND 9223372036854775807
GROUP BY company_id;

COMMIT;
