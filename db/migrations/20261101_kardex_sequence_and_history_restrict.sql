BEGIN;
SET LOCAL lock_timeout = '5s';

ALTER TABLE public.stock
  ADD COLUMN IF NOT EXISTS kardex_sequence integer NOT NULL DEFAULT 0;
ALTER TABLE public.kardex
  ADD COLUMN IF NOT EXISTS sequence integer;

CREATE UNIQUE INDEX IF NOT EXISTS kardex_inventory_sequence_unique_idx
  ON public.kardex (company_id, product_id, variant_id, warehouse_id, sequence)
  WHERE sequence IS NOT NULL;

ALTER TABLE public.stock DROP CONSTRAINT IF EXISTS stock_product_id_products_id_fk;
ALTER TABLE public.stock ADD CONSTRAINT stock_product_id_products_id_fk
  FOREIGN KEY (product_id) REFERENCES public.products(id) ON DELETE RESTRICT ON UPDATE NO ACTION;
ALTER TABLE public.stock DROP CONSTRAINT IF EXISTS stock_variant_id_product_variants_id_fk;
ALTER TABLE public.stock ADD CONSTRAINT stock_variant_id_product_variants_id_fk
  FOREIGN KEY (variant_id) REFERENCES public.product_variants(id) ON DELETE RESTRICT ON UPDATE NO ACTION;
ALTER TABLE public.stock DROP CONSTRAINT IF EXISTS stock_warehouse_id_warehouses_id_fk;
ALTER TABLE public.stock ADD CONSTRAINT stock_warehouse_id_warehouses_id_fk
  FOREIGN KEY (warehouse_id) REFERENCES public.warehouses(id) ON DELETE RESTRICT ON UPDATE NO ACTION;

ALTER TABLE public.lots DROP CONSTRAINT IF EXISTS lots_product_id_products_id_fk;
ALTER TABLE public.lots ADD CONSTRAINT lots_product_id_products_id_fk
  FOREIGN KEY (product_id) REFERENCES public.products(id) ON DELETE RESTRICT ON UPDATE NO ACTION;
ALTER TABLE public.lots DROP CONSTRAINT IF EXISTS lots_variant_id_product_variants_id_fk;
ALTER TABLE public.lots ADD CONSTRAINT lots_variant_id_product_variants_id_fk
  FOREIGN KEY (variant_id) REFERENCES public.product_variants(id) ON DELETE RESTRICT ON UPDATE NO ACTION;
ALTER TABLE public.lots DROP CONSTRAINT IF EXISTS lots_warehouse_id_warehouses_id_fk;
ALTER TABLE public.lots ADD CONSTRAINT lots_warehouse_id_warehouses_id_fk
  FOREIGN KEY (warehouse_id) REFERENCES public.warehouses(id) ON DELETE RESTRICT ON UPDATE NO ACTION;

ALTER TABLE public.movements DROP CONSTRAINT IF EXISTS movements_warehouse_origin_id_warehouses_id_fk;
ALTER TABLE public.movements ADD CONSTRAINT movements_warehouse_origin_id_warehouses_id_fk
  FOREIGN KEY (warehouse_origin_id) REFERENCES public.warehouses(id) ON DELETE RESTRICT ON UPDATE NO ACTION;
ALTER TABLE public.movements DROP CONSTRAINT IF EXISTS movements_warehouse_destination_id_warehouses_id_fk;
ALTER TABLE public.movements ADD CONSTRAINT movements_warehouse_destination_id_warehouses_id_fk
  FOREIGN KEY (warehouse_destination_id) REFERENCES public.warehouses(id) ON DELETE RESTRICT ON UPDATE NO ACTION;

ALTER TABLE public.movement_items DROP CONSTRAINT IF EXISTS movement_items_movement_id_movements_id_fk;
ALTER TABLE public.movement_items ADD CONSTRAINT movement_items_movement_id_movements_id_fk
  FOREIGN KEY (movement_id) REFERENCES public.movements(id) ON DELETE RESTRICT ON UPDATE NO ACTION;
ALTER TABLE public.movement_items DROP CONSTRAINT IF EXISTS movement_items_product_id_products_id_fk;
ALTER TABLE public.movement_items ADD CONSTRAINT movement_items_product_id_products_id_fk
  FOREIGN KEY (product_id) REFERENCES public.products(id) ON DELETE RESTRICT ON UPDATE NO ACTION;
ALTER TABLE public.movement_items DROP CONSTRAINT IF EXISTS movement_items_variant_id_product_variants_id_fk;
ALTER TABLE public.movement_items ADD CONSTRAINT movement_items_variant_id_product_variants_id_fk
  FOREIGN KEY (variant_id) REFERENCES public.product_variants(id) ON DELETE RESTRICT ON UPDATE NO ACTION;
ALTER TABLE public.movement_items DROP CONSTRAINT IF EXISTS movement_items_lot_id_lots_id_fk;
ALTER TABLE public.movement_items ADD CONSTRAINT movement_items_lot_id_lots_id_fk
  FOREIGN KEY (lot_id) REFERENCES public.lots(id) ON DELETE RESTRICT ON UPDATE NO ACTION;

ALTER TABLE public.kardex DROP CONSTRAINT IF EXISTS kardex_movement_id_movements_id_fk;
ALTER TABLE public.kardex ADD CONSTRAINT kardex_movement_id_movements_id_fk
  FOREIGN KEY (movement_id) REFERENCES public.movements(id) ON DELETE RESTRICT ON UPDATE NO ACTION;
ALTER TABLE public.kardex DROP CONSTRAINT IF EXISTS kardex_movement_item_id_movement_items_id_fk;
ALTER TABLE public.kardex ADD CONSTRAINT kardex_movement_item_id_movement_items_id_fk
  FOREIGN KEY (movement_item_id) REFERENCES public.movement_items(id) ON DELETE RESTRICT ON UPDATE NO ACTION;
ALTER TABLE public.kardex DROP CONSTRAINT IF EXISTS kardex_product_id_products_id_fk;
ALTER TABLE public.kardex ADD CONSTRAINT kardex_product_id_products_id_fk
  FOREIGN KEY (product_id) REFERENCES public.products(id) ON DELETE RESTRICT ON UPDATE NO ACTION;
ALTER TABLE public.kardex DROP CONSTRAINT IF EXISTS kardex_variant_id_product_variants_id_fk;
ALTER TABLE public.kardex ADD CONSTRAINT kardex_variant_id_product_variants_id_fk
  FOREIGN KEY (variant_id) REFERENCES public.product_variants(id) ON DELETE RESTRICT ON UPDATE NO ACTION;
ALTER TABLE public.kardex DROP CONSTRAINT IF EXISTS kardex_warehouse_id_warehouses_id_fk;
ALTER TABLE public.kardex ADD CONSTRAINT kardex_warehouse_id_warehouses_id_fk
  FOREIGN KEY (warehouse_id) REFERENCES public.warehouses(id) ON DELETE RESTRICT ON UPDATE NO ACTION;
ALTER TABLE public.kardex DROP CONSTRAINT IF EXISTS kardex_lot_id_lots_id_fk;
ALTER TABLE public.kardex ADD CONSTRAINT kardex_lot_id_lots_id_fk
  FOREIGN KEY (lot_id) REFERENCES public.lots(id) ON DELETE RESTRICT ON UPDATE NO ACTION;

COMMIT;
