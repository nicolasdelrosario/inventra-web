import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { getApiErrorMessage } from "@/lib/api-error";
import { api } from "@/lib/eden";
import { getStockBalanceConflictError } from "@/models/stocks/balance-conflict";
import {
  AdjustStockSchema,
  StockLocation,
  TransferStockSchema,
} from "@/models/stocks/schemas";
import { getInactiveWarehouseDestinationError } from "@/models/warehouses/destination-conflict";

function stockBalanceKey(location: StockLocation) {
  const { productId, variantId, warehouseId } = location;
  return ["stocks", "balance", productId, variantId, warehouseId] as const;
}

export function useStockBalance(location: StockLocation) {
  return useQuery({
    queryKey: stockBalanceKey(location),
    enabled: Boolean(location.productId && location.variantId && location.warehouseId),
    staleTime: 0,
    queryFn: async () => {
      const res = await api.v1.stocks.balance.get({ query: location });
      if (res.error) throw new Error(getApiErrorMessage(res.error, "No se pudo consultar el saldo"));
      return res.data;
    },
  });
}

export function useGetStocks() {
  return useQuery({
    queryKey: ["stocks"],
    queryFn: async () => {
      const res = await api.v1.stocks.get();

      if (res.error) {
        throw new Error(getApiErrorMessage(res.error, "Error al obtener stocks"));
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
        throw getStockBalanceConflictError(res.error) ??
          new Error(getApiErrorMessage(res.error, "Error al ajustar stock"));
      }

      return res.data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["stocks"] }),
    onError: (_error, location) => queryClient.invalidateQueries({ queryKey: stockBalanceKey(location) }),
  });
}

export function useTransferStock() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: TransferStockSchema) => {
      const res = await api.v1.stocks.transfer.post(data);

      if (res.error) {
        throw getInactiveWarehouseDestinationError(res.error) ?? new Error(
          getApiErrorMessage(res.error, "Error al transferir stock")
        );
      }

      return res.data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["stocks"] }),
    onError: (_error, { productId, variantId, fromWarehouseId }) => {
      void queryClient.invalidateQueries({ queryKey: ["warehouses"] });
      return queryClient.invalidateQueries({
        queryKey: stockBalanceKey({ productId, variantId, warehouseId: fromWarehouseId }),
      });
    },
  });
}
