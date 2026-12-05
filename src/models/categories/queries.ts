import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createQuery } from "react-query-kit";

import { getApiErrorMessage } from "@/lib/api-error";
import { api } from "@/lib/eden";
import { CategorySelectionChangedError } from "@/models/categories/errors";
import {
  CreateCategorySchema,
  UpdateCategorySchema,
} from "@/models/categories/schemas";

export const useCategories = createQuery({
  queryKey: ["categories"],
  fetcher: async () => {
    const res = await api.v1.categories.get();

    if (res.error) {
      throw new Error(
        getApiErrorMessage(res.error, "Error al obtener categorías")
      );
    }

    return res.data;
  },
});

export const useCategoryParents = createQuery({
  queryKey: ["categories", "parents"],
  fetcher: async (query: { id?: string }) => {
    const res = await api.v1.categories.parents.get({ query });
    if (res.error) {
      throw new Error(getApiErrorMessage(res.error, "No se pudieron cargar las categorías padre."));
    }
    return res.data;
  },
});

export function useCreateCategory() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: CreateCategorySchema) => {
      const res = await api.v1.categories.post(data);

      if (res.error) {
        throw new Error(getApiErrorMessage(res.error, "Error al crear categoría"));
      }

      return res.data;
    },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["categories"] }),
  });
}

export function useUpdateCategory() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      data,
    }: {
      id: string;
      data: UpdateCategorySchema;
    }) => {
      const res = await api.v1.categories({ id }).patch(data);

      if (res.error) {
        throw new Error(
          getApiErrorMessage(res.error, "Error al actualizar categoría")
        );
      }

      return res.data;
    },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["categories"] }),
  });
}

export function useDeleteCategories() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (ids: string[]) => {
      const res = await api.v1.categories.bulk.delete({ ids });
      if (res.error) {
        const detail = typeof res.error === "object" && "value" in res.error
          ? res.error.value
          : undefined;
        if (res.status === 409 && typeof detail === "object" && detail &&
          "code" in detail && detail.code === CategorySelectionChangedError.code) {
          throw new CategorySelectionChangedError();
        }
        throw new Error(getApiErrorMessage(res.error, "No se pudo eliminar la selección."));
      }
      if (res.status !== 204) throw new Error("No se pudo confirmar la eliminación.");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["categories"] });
    },
  });
}
