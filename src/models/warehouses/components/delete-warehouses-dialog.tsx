"use client";

import {
  DeleteSelectionDialog,
  type DeleteSelectionDialogControls,
} from "@/components/data-table/delete-selection-dialog";
import type { WarehousesService } from "@/models/warehouses/mvc/service";
import { useDeleteWarehouses } from "@/models/warehouses/queries";

type Warehouse = Awaited<ReturnType<typeof WarehousesService.getAll>>["data"][number];

type Props = DeleteSelectionDialogControls & { warehouses: Warehouse[] };

export function DeleteWarehousesDialog({ warehouses, ...props }: Props) {
  const mutation = useDeleteWarehouses();
  const single = warehouses.length === 1;

  return (
    <DeleteSelectionDialog
      {...props}
      ids={warehouses.map(({ id }) => id)}
      label={single ? "almacén" : "almacenes"}
      successMessage={single ? "Almacén eliminado" : "Almacenes eliminados"}
      mutation={mutation}
    />
  );
}
