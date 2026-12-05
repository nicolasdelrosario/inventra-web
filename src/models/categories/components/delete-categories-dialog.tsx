"use client";

import {
  DeleteSelectionDialog,
  type DeleteSelectionDialogControls,
} from "@/components/data-table/delete-selection-dialog";
import { CategorySelectionChangedError } from "@/models/categories/errors";
import type { CategoriesService } from "@/models/categories/mvc/service";
import { useDeleteCategories } from "@/models/categories/queries";

type Category = Awaited<ReturnType<typeof CategoriesService.getAll>>["data"][number];
type Props = DeleteSelectionDialogControls & { categories: Category[] };

export function DeleteCategoriesDialog({ categories, ...props }: Props) {
  const mutation = useDeleteCategories();
  const single = categories.length === 1;

  return (
    <DeleteSelectionDialog
      {...props}
      ids={categories.map(({ id }) => id)}
      label={single ? "categoría" : "categorías"}
      impact="Los productos vinculados quedarán sin categoría. Las subcategorías que se conserven pasarán al nivel raíz."
      reviewSelection={mutation.error instanceof CategorySelectionChangedError}
      successMessage={single ? "Categoría eliminada" : "Categorías eliminadas"}
      mutation={mutation}
    />
  );
}
