import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/eden";
import {
  CreateCategorySchema,
  UpdateCategorySchema,
} from "@/models/categories/schemas";

export function useCategories() {
  return useQuery({
    queryKey: ["categories", "all"],
    queryFn: async () => {
      const res = await api.v1.categories.get();

      if (res.error) {
        throw new Error(
          res.error.value?.message ?? "Error al obtener categorías"
        );
      }
      return res.data;
    },
  });
}

export function useCreateCategory() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: CreateCategorySchema) => {
      const res = await api.v1.categories.post(data);

      if (res.error) {
        throw new Error(res.error.value?.message ?? "Error al crear categoría");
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
          res.error.value?.message ?? "Error al actualizar categoría"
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
      await Promise.all(
        ids.map(async (id) => {
          const res = await api.v1.categories({ id }).delete();
          if (res.error) {
            throw new Error(
              res.error.value?.message ?? "Error al eliminar categoría"
            );
          }
        })
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["categories"] });
    },
  });
}
