import { useMutation, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/eden";
import { CreateTagSchema, UpdateTagSchema } from "@/models/tags/schemas";

export function useCreateTag() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: CreateTagSchema) => {
      const res = await api.v1.tags.post(data);

      if (res.error) {
        throw new Error(
          res.error.value?.message ?? "Error al crear la etiqueta"
        );
      }

      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tags"] });
    },
  });
}

export function useUpdateTag() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: UpdateTagSchema }) => {
      const res = await api.v1.tags({ id }).patch(data);

      if (res.error) {
        throw new Error(
          res.error.value?.message ?? "Error al actualizar la etiqueta"
        );
      }

      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tags"] });
    },
  });
}

export function useDeleteTags() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (ids: string[]) => {
      await Promise.all(
        ids.map(async (id) => {
          const res = await api.v1.tags({ id }).delete();

          if (res.error) {
            throw new Error(
              res.error.value?.message ?? "Error al eliminar la etiqueta"
            );
          }
        })
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tags"] });
    },
  });
}
