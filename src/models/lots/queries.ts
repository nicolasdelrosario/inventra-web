import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createQuery } from "react-query-kit";

import { getApiErrorMessage } from "@/lib/api-error";
import { api } from "@/lib/eden";
import { CreateLotSchema, UpdateLotSchema } from "@/models/lots/schemas";

export const useLots = createQuery({
  queryKey: ["lots"],
  fetcher: async () => {
    const res = await api.v1.lots.get();

    if (res.error)
      throw new Error(getApiErrorMessage(res.error, "Error al obtener lotes"));

    return res.data;
  },
});

export function useCreateLot() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: CreateLotSchema) => {
      const res = await api.v1.lots.post(data);

      if (res.error)
        throw new Error(getApiErrorMessage(res.error, "Error al crear lote"));

      return res.data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["lots"] }),
  });
}

export function useUpdateLot() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: UpdateLotSchema }) => {
      const res = await api.v1.lots({ id }).patch(data);

      if (res.error)
        throw new Error(getApiErrorMessage(res.error, "Error al actualizar lote"));

      return res.data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["lots"] }),
  });
}

export function useDeleteLots() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (ids: string[]) => {
      await Promise.all(
        ids.map(async (id) => {
          const res = await api.v1.lots({ id }).delete();
          if (res.error)
            throw new Error(
              getApiErrorMessage(res.error, "Error al eliminar lote")
            );
        })
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["lots"] });
    },
  });
}
