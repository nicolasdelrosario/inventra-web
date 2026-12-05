import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { getApiErrorMessage } from "@/lib/api-error";
import { api } from "@/lib/eden";
import { idParamsSchema } from "@/lib/schemas";
import { WORKSPACE_CHANGED, WORKSPACE_HEADER } from "@/lib/workspace-session";
import { refreshUnreadAlertCount } from "@/models/inventory-alerts/unread-count";
import { getStockBalanceConflictError } from "@/models/stocks/balance-conflict";
import {
  RetryableAdjustStock,
  RetryableTransferStock,
  stockAdjustmentKeyHeader,
  stockAdjustmentKeyReused,
  StockLocation,
  stockTransferKeyHeader,
  stockTransferMovementPrefix,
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

export class StockAdjustmentUnconfirmedError extends Error {
  constructor(message = "No se pudo confirmar el ajuste.") {
    super(message);
  }
}

export function useAdjustStock() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: RetryableAdjustStock) => {
      const res = await api.v1.stocks.adjust.post(data).catch(() => null);
      if (
        !res?.response ||
        res.response.headers.get(stockAdjustmentKeyHeader) !== data.idempotencyKey
      ) {
        throw new StockAdjustmentUnconfirmedError();
      }
      if (res.error && [400, 409].includes(res.response.status)) {
        const detail = typeof res.error === "object" && "value" in res.error ? res.error.value : undefined;
        if (typeof detail === "object" && detail !== null &&
          "code" in detail && detail.code === stockAdjustmentKeyReused) {
          throw new StockAdjustmentUnconfirmedError(
            "La solicitud corresponde a otro ajuste. Revisa el historial de movimientos."
          );
        }
        throw getStockBalanceConflictError(res.error) ??
          new Error(getApiErrorMessage(res.error, "No se pudo ajustar el stock."));
      }
      if (res.error || res.response.status !== 204) {
        throw new StockAdjustmentUnconfirmedError();
      }
    },
    onSuccess: () => {
      void refreshUnreadAlertCount(queryClient);
      return queryClient.invalidateQueries({ queryKey: ["stocks"] });
    },
    onError: (error, location) => {
      if (error instanceof StockAdjustmentUnconfirmedError) return;
      return queryClient.invalidateQueries({ queryKey: stockBalanceKey(location) });
    },
  });
}

export class TransferResultUnavailableError extends Error {
  constructor(message = "No se pudo confirmar la transferencia.") {
    super(message);
  }
}

export function useTransferStock() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: RetryableTransferStock) => {
      const res = await api.v1.stocks.transfer.post(data).catch(() => null);
      if (!res?.response || res.response.status >= 500) {
        throw new TransferResultUnavailableError();
      }
      const matchingKey =
        res.response.headers.get(stockTransferKeyHeader) === data.idempotencyKey.toLowerCase();

      if (res.error) {
        const message = getApiErrorMessage(res.error, "Error al transferir stock");
        if (
          !matchingKey ||
          ![400, 409].includes(res.response.status) ||
          res.response.headers.get(WORKSPACE_HEADER) === WORKSPACE_CHANGED
        ) {
          throw new TransferResultUnavailableError(message);
        }
        throw getInactiveWarehouseDestinationError(res.error) ?? new Error(message);
      }

      const location = res.response.headers.get("location");
      const movement = idParamsSchema.safeParse({ id: location?.split("/").at(-1) }).data;
      if (
        !matchingKey || res.response.status !== 204 ||
        !movement || location !== stockTransferMovementPrefix + movement.id
      ) throw new TransferResultUnavailableError();
      return movement.id;
    },
    onSuccess: () => {
      void refreshUnreadAlertCount(queryClient);
      return queryClient.invalidateQueries({ queryKey: ["stocks"] });
    },
    onError: (_error, { productId, variantId, fromWarehouseId }) => {
      void queryClient.invalidateQueries({ queryKey: ["warehouses"] });
      return queryClient.invalidateQueries({
        queryKey: stockBalanceKey({ productId, variantId, warehouseId: fromWarehouseId }),
      });
    },
  });
}
