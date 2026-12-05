import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createQuery } from "react-query-kit";
import z from "zod";

import { getApiErrorMessage } from "@/lib/api-error";
import { api } from "@/lib/eden";
import { idParamsSchema } from "@/lib/schemas";
import { WORKSPACE_CHANGED, WORKSPACE_HEADER } from "@/lib/workspace-session";
import { refreshUnreadAlertCount } from "@/models/inventory-alerts/unread-count";
import { PurchaseOrderCreationUnconfirmedError, PurchaseOrderDraftConflictError } from "@/models/purchase-orders/errors";
import {
  purchaseOrderCreateKeyHeader,
  purchaseOrderCreateKeyReused,
  purchaseReceiptRequestHeader,
  type ReceivePurchaseOrderSchema,
  type RetryablePurchaseOrder,
  type UpdatePurchaseOrderSchema,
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
  return usePurchaseOrderMutation(async (data: RetryablePurchaseOrder) => {
    const result = await api.v1["purchase-orders"].post(data).catch(() => null);
    if (
      !result?.response ||
      result.response.headers.get(purchaseOrderCreateKeyHeader) !== data.idempotencyKey
    ) {
      throw new PurchaseOrderCreationUnconfirmedError();
    }
    const { response, error } = result;
    if (error && [400, 409].includes(response.status)) {
      const detail = typeof error === "object" && "value" in error ? error.value : undefined;
      if (typeof detail === "object" && detail !== null && "code" in detail &&
        detail.code === purchaseOrderCreateKeyReused) {
        throw new PurchaseOrderCreationUnconfirmedError(
          "La solicitud corresponde a otro borrador. Consulta el listado de órdenes."
        );
      }
      throw getInactiveWarehouseDestinationError(error) ?? new Error(
        getApiErrorMessage(error, "No se pudo crear la orden.")
      );
    }
    const confirmation = idParamsSchema.safeParse(result.data);
    if (response.status !== 201 || !confirmation.success) {
      throw new PurchaseOrderCreationUnconfirmedError();
    }
    return confirmation.data;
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

const receiptResultSchema = z.object({
  movementId: z.uuid(),
  receipt: z.object({
    id: z.uuid(),
    purchaseOrderId: z.uuid(),
    idempotencyKey: z.string(),
    movementId: z.uuid(),
  }),
});
const receiptUnconfirmedMessage = "No se pudo confirmar la recepción";

export function useReceivePurchaseOrder() {
  const queryClient = useQueryClient();

  return usePurchaseOrderMutation(
    async ({ id, data }: { id: string; data: ReceivePurchaseOrderSchema }) => {
      const response = await api.v1["purchase-orders"]({ id }).receive.post(data).catch(() => null);
      if (!response?.response || response.response.status >= 500) {
        throw new Error(receiptUnconfirmedMessage);
      }
      if (response.error) {
        const message = getApiErrorMessage(response.error, "");
        const detail = typeof response.error === "object" && "value" in response.error
          ? response.error.value
          : undefined;
        const workspaceChanged =
          response.response.headers.get(WORKSPACE_HEADER) === WORKSPACE_CHANGED ||
          (typeof detail === "object" && detail !== null && "code" in detail && detail.code === WORKSPACE_CHANGED);
        if (workspaceChanged) throw new Error(message || receiptUnconfirmedMessage);

        if (
          message && (response.status === 400 || response.status === 409) &&
          response.response.headers.get(purchaseReceiptRequestHeader) === `${id}:${data.idempotencyKey}`
        ) {
          throw new PurchaseReceiptValidationError(message);
        }
        throw new Error(receiptUnconfirmedMessage);
      }
      const confirmation = receiptResultSchema.safeParse(response.data).data;
      if (
        response.status !== 200 ||
        !confirmation ||
        confirmation.receipt.purchaseOrderId !== id ||
        confirmation.receipt.idempotencyKey !== data.idempotencyKey ||
        confirmation.receipt.movementId !== confirmation.movementId
      ) {
        throw new Error(receiptUnconfirmedMessage);
      }
      void refreshUnreadAlertCount(queryClient);
      return confirmation.movementId;
    }
  );
}

export class PurchaseReceiptValidationError extends Error {}
