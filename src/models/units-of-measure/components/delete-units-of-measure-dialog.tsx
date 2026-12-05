"use client";

import {
  DeleteSelectionDialog,
  type DeleteSelectionDialogControls,
} from "@/components/data-table/delete-selection-dialog";
import type { UnitsOfMeasureService } from "@/models/units-of-measure/mvc/service";
import { useDeleteUnitsOfMeasure } from "@/models/units-of-measure/queries";

type UnitOfMeasure = Awaited<ReturnType<typeof UnitsOfMeasureService.getAll>>["data"][number];
type Props = DeleteSelectionDialogControls & { unitsOfMeasure: UnitOfMeasure[] };

export function DeleteUnitsOfMeasureDialog({ unitsOfMeasure, ...props }: Props) {
  const mutation = useDeleteUnitsOfMeasure();
  const single = unitsOfMeasure.length === 1;

  return (
    <DeleteSelectionDialog
      {...props}
      ids={unitsOfMeasure.map(({ id }) => id)}
      label={single ? "unidad de medida" : "unidades de medida"}
      successMessage={single ? "Unidad de medida eliminada" : "Unidades de medida eliminadas"}
      mutation={mutation}
    />
  );
}
