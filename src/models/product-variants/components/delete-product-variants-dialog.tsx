"use client";

import {
  DeleteSelectionDialog,
  type DeleteSelectionDialogControls,
} from "@/components/data-table/delete-selection-dialog";
import type { ProductVariantsService } from "@/models/product-variants/mvc/service";
import { useDeleteProductVariants } from "@/models/product-variants/queries";

type ProductVariant = Awaited<ReturnType<typeof ProductVariantsService.getByProduct>>["data"][number];

type Props = DeleteSelectionDialogControls & { productVariants: ProductVariant[] };

export function DeleteProductVariantsDialog({ productVariants, ...props }: Props) {
  const mutation = useDeleteProductVariants();
  const single = productVariants.length === 1;

  return (
    <DeleteSelectionDialog
      {...props}
      ids={productVariants.map(({ id }) => id)}
      label={single ? "variante" : "variantes"}
      successMessage={single ? "Variante eliminada" : "Variantes eliminadas"}
      mutation={mutation}
    />
  );
}
