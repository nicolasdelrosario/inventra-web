import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createQuery } from "react-query-kit";

import { getApiErrorMessage } from "@/lib/api-error";
import { api } from "@/lib/eden";
import { PurchaseOrderDraftConflictError } from "@/models/purchase-orders/errors";
import type {
  CreatePurchaseOrderSchema,
  ReceivePurchaseOrderSchema,
  UpdatePurchaseOrderSchema,
} from "@/models/purchase-orders/schemas";
import { getInactiveWarehouseDestinationError } from "@/models/warehouses/destination-conflict";

export const usePurchaseOrderVariantOptions = createQuery({
  queryKey: ["product-variants", "purchase-order-options"],
  fetcher: async (query: { q: string }, { signal }) => {
    const response = await api.v1["purchase-orders"]["variant-options"].get({ query, fetch: { signal } });
    if (response.error) {
      throw new Error(getApiErrorMessage(response.error, "No se pudieron buscar variantes"));
    }
    return response.data;
  },
});

function usePurchaseOrderMutation<TVariables, TResult>(
  mutationFn: (variables: TVariables) => Promise<TResult>
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["purchase-orders"] });
      queryClient.invalidateQueries({ queryKey: ["stocks"] });
      queryClient.invalidateQueries({ queryKey: ["lots"] });
      queryClient.invalidateQueries({ queryKey: ["kardex"] });
    },
  });
}

export function useCreatePurchaseOrder() {
  return usePurchaseOrderMutation(async (data: CreatePurchaseOrderSchema) => {
    const response = await api.v1["purchase-orders"].post(data);
    if (!response.data) {
      throw getInactiveWarehouseDestinationError(response.error) ?? new Error(
        getApiErrorMessage(response.error, "Error al crear la orden")
      );
    }
    return response.data;
  });
}

export function useUpdatePurchaseOrder() {
  return usePurchaseOrderMutation(
    async ({ id, data }: { id: string; data: UpdatePurchaseOrderSchema }) => {
      const response = await api.v1["purchase-orders"]({ id }).patch(data);
      if (!response.data) {
        throw draftError(response.error, "Error al actualizar la orden");
      }
      return response.data;
    }
  );
}

type DraftTransition = { id: string; expectedUpdatedAt: string };

function draftError(error: unknown, fallback: string) {
  const warehouseError = getInactiveWarehouseDestinationError(error);
  if (warehouseError) return warehouseError;
  const detail = typeof error === "object" && error && "value" in error ? error.value : undefined;
  if (typeof detail === "object" && detail && "code" in detail &&
    detail.code === PurchaseOrderDraftConflictError.code) {
    return new PurchaseOrderDraftConflictError();
  }
  return new Error(getApiErrorMessage(error, fallback));
}

export function useSendPurchaseOrder() {
  return usePurchaseOrderMutation(async ({ id, expectedUpdatedAt }: DraftTransition) => {
    const response = await api.v1["purchase-orders"]({ id }).send.post({ expectedUpdatedAt });
    if (response.error) {
      throw draftError(response.error, "Error al enviar la orden");
    }
    return response.data;
  });
}

export function useCancelPurchaseOrder() {
  return usePurchaseOrderMutation(async ({ id, expectedUpdatedAt }: DraftTransition) => {
    const response = await api.v1["purchase-orders"]({ id }).delete({}, { query: { expectedUpdatedAt } });
    if (response.error) {
      throw draftError(response.error, "Error al cancelar la orden");
    }
    return response.data;
  });
}

export function useReceivePurchaseOrder() {
  return usePurchaseOrderMutation(
    async ({ id, data }: { id: string; data: ReceivePurchaseOrderSchema }) => {
      const response = await api.v1["purchase-orders"]({ id }).receive.post(data);
      if (response.error) {
        const message = getApiErrorMessage(response.error, "");
        if (message && [400, 409, 422].includes(response.status)) {
          throw new PurchaseReceiptValidationError(
            message,
            response.status === 409
          );
        }
        throw new Error(message || "No se pudo confirmar la recepción");
      }
      return response.data;
    }
  );
}

export class PurchaseReceiptValidationError extends Error {
  constructor(message: string, readonly isConflict: boolean) {
    super(message);
  }
}
