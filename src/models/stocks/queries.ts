import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/eden";
import {
  AdjustStockSchema,
  TransferStockSchema,
} from "@/models/stocks/schemas";

export function useGetStocks() {
  return useQuery({
    queryKey: ["stocks"],
    queryFn: async () => {
      const res = await api.v1.stocks.get();

      if (res.error) {
        throw new Error(res.error.value?.message ?? "Error al obtener stocks");
      }

      return res.data;
    },
  });
}

export function useAdjustStock() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: AdjustStockSchema) => {
      const res = await api.v1.stocks.adjust.post(data);

      if (res.error) {
        throw new Error(res.error.value?.message ?? "Error al ajustar stock");
      }

      return res.data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["stocks"] }),
  });
}

export function useTransferStock() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: TransferStockSchema) => {
      const res = await api.v1.stocks.transfer.post(data);

      if (res.error) {
        throw new Error(
          res.error.value?.message ?? "Error al transferir stock"
        );
      }

      return res.data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["stocks"] }),
  });
}
