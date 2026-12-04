"use client";

import {
  DeleteSelectionDialog,
  type DeleteSelectionDialogControls,
} from "@/components/data-table/delete-selection-dialog";
import type { ProductSuppliersService } from "@/models/product-suppliers/mvc/service";
import { useDeleteProductSuppliers } from "@/models/product-suppliers/queries";

type ProductSupplier = Awaited<ReturnType<typeof ProductSuppliersService.getByProduct>>["data"][number];

type Props = DeleteSelectionDialogControls & { productSuppliers: ProductSupplier[] };

export function DeleteProductSuppliersDialog({ productSuppliers, ...props }: Props) {
  const mutation = useDeleteProductSuppliers();
  const single = productSuppliers.length === 1;

  return (
    <DeleteSelectionDialog
      {...props}
      ids={productSuppliers.map(({ id }) => id)}
      label={single ? "vínculo con proveedor" : "vínculos con proveedores"}
      successMessage={single ? "Proveedor desvinculado del producto" : "Proveedores desvinculados del producto"}
      mutation={mutation}
    />
  );
}
