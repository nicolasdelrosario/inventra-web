import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createQuery } from "react-query-kit";

import { getApiErrorMessage } from "@/lib/api-error";
import { api } from "@/lib/eden";
import { refreshUnreadAlertCount } from "@/models/inventory-alerts/unread-count";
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
    onSuccess: (_lot, { data }) => {
      if (data.expirationDate !== undefined) void refreshUnreadAlertCount(queryClient);
      return queryClient.invalidateQueries({ queryKey: ["lots"] });
    },
  });
}

export function useDeleteLots() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (ids: string[]) => {
      const res = await api.v1.lots.bulk.delete({ ids });
      if (res.error) {
        throw new Error(getApiErrorMessage(res.error, "Error al eliminar los lotes seleccionados"));
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["lots"] });
    },
  });
}
