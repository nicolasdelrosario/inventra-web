"use client";

import {
  DeleteSelectionDialog,
  type DeleteSelectionDialogControls,
} from "@/components/data-table/delete-selection-dialog";
import type { ProductOptionsService } from "@/models/product-options/mvc/service";
import { useDeleteProductOptions } from "@/models/product-options/queries";

type ProductOption = Awaited<ReturnType<typeof ProductOptionsService.getByProduct>>["data"][number];

type Props = DeleteSelectionDialogControls & { productOptions: ProductOption[] };

export function DeleteProductOptionsDialog({ productOptions, ...props }: Props) {
  const mutation = useDeleteProductOptions();
  const single = productOptions.length === 1;

  return (
    <DeleteSelectionDialog
      {...props}
      ids={productOptions.map(({ id }) => id)}
      label={single ? "opción" : "opciones"}
      successMessage={single ? "Opción eliminada del producto" : "Opciones eliminadas del producto"}
      mutation={mutation}
    />
  );
}
