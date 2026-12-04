"use client";

import {
  DeleteSelectionDialog,
  type DeleteSelectionDialogControls,
} from "@/components/data-table/delete-selection-dialog";
import type { ProductsService } from "@/models/products/mvc/service";
import { useDeleteProducts } from "@/models/products/queries";

type Product = Awaited<ReturnType<typeof ProductsService.getAll>>["data"][number];

type Props = DeleteSelectionDialogControls & { products: Product[] };

export function DeleteProductsDialog({ products, ...props }: Props) {
  const mutation = useDeleteProducts();
  const single = products.length === 1;

  return (
    <DeleteSelectionDialog
      {...props}
      ids={products.map(({ id }) => id)}
      label={single ? "producto" : "productos"}
      successMessage={single ? "Producto eliminado" : "Productos eliminados"}
      mutation={mutation}
    />
  );
}
