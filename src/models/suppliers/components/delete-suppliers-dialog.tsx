"use client";

import {
  DeleteSelectionDialog,
  type DeleteSelectionDialogControls,
} from "@/components/data-table/delete-selection-dialog";
import type { SuppliersService } from "@/models/suppliers/mvc/service";
import { useDeleteSuppliers } from "@/models/suppliers/queries";

type Supplier = Awaited<ReturnType<typeof SuppliersService.getAll>>["data"][number];

type Props = DeleteSelectionDialogControls & { suppliers: Supplier[] };

export function DeleteSuppliersDialog({ suppliers, ...props }: Props) {
  const mutation = useDeleteSuppliers();
  const single = suppliers.length === 1;

  return (
    <DeleteSelectionDialog
      {...props}
      ids={suppliers.map(({ id }) => id)}
      label={single ? "proveedor" : "proveedores"}
      successMessage={single ? "Proveedor eliminado" : "Proveedores eliminados"}
      mutation={mutation}
    />
  );
}
