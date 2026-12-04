"use client";

import {
  DeleteSelectionDialog,
  type DeleteSelectionDialogControls,
} from "@/components/data-table/delete-selection-dialog";
import type { LotsService } from "@/models/lots/mvc/service";
import { useDeleteLots } from "@/models/lots/queries";

type Lot = Awaited<ReturnType<typeof LotsService.getAll>>["data"][number];

type Props = DeleteSelectionDialogControls & { lots: Lot[] };

export function DeleteLotsDialog({ lots, ...props }: Props) {
  const mutation = useDeleteLots();
  const single = lots.length === 1;

  return (
    <DeleteSelectionDialog
      {...props}
      ids={lots.map(({ id }) => id)}
      label={single ? "lote" : "lotes"}
      successMessage={single ? "Lote eliminado" : "Lotes eliminados"}
      mutation={mutation}
    />
  );
}
