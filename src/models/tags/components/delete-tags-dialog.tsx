"use client";

import {
  DeleteSelectionDialog,
  type DeleteSelectionDialogControls,
} from "@/components/data-table/delete-selection-dialog";
import { useDeleteTags } from "@/models/tags/queries";
import type { Tag } from "@/server/db/schema";

type Props = DeleteSelectionDialogControls & { tags: Tag[] };

export function DeleteTagsDialog({ tags, ...props }: Props) {
  const mutation = useDeleteTags();
  const single = tags.length === 1;

  return (
    <DeleteSelectionDialog
      {...props}
      ids={tags.map(({ id }) => id)}
      label={single ? "etiqueta" : "etiquetas"}
      successMessage={single ? "Etiqueta eliminada" : "Etiquetas eliminadas"}
      mutation={mutation}
    />
  );
}
