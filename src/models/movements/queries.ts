import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createQuery } from "react-query-kit";

import { getApiErrorMessage } from "@/lib/api-error";
import { api } from "@/lib/eden";
import { idParamsSchema } from "@/lib/schemas";
import { WORKSPACE_CHANGED, WORKSPACE_HEADER } from "@/lib/workspace-session";
import { refreshUnreadAlertCount } from "@/models/inventory-alerts/unread-count";
import { matchesMovementCatalogSelection, MovementCatalogConflictError, movementCatalogConflictSchema } from "@/models/movements/catalog-conflict";
import {
  type CreateMovementSchema,
  type MovementLotOptions,
  movementRequestKeyHeader,
  type RetryableMovement,
} from "@/models/movements/schemas";
import { getMovementWarehouseConflict } from "@/models/warehouses/movement-conflict";

export const useMovements = createQuery({
  queryKey: ["movements"],
  fetcher: async () => {
    const res = await api.v1.movements.get();

    if (res.error) {
      throw new Error(
        getApiErrorMessage(res.error, "Error al obtener movimientos")
      );
    }

    return res.data;
  },
});

export const useMovement = createQuery({
  queryKey: ["movement"],
  fetcher: async (id: string) => {
    const res = await api.v1.movements({ id }).get();

    if (res.error) {
      throw new Error(
        getApiErrorMessage(res.error, "Error al obtener movimiento")
      );
    }

    return res.data;
  },
});

export const useMovementLotOptions = createQuery({
  queryKey: ["lots", "movement-options"],
  fetcher: async (query: MovementLotOptions) => {
    const res = await api.v1.movements["lot-options"].get({ query });
    if (res.error) {
      throw new Error(getApiErrorMessage(res.error, "No se pudieron cargar los lotes"));
    }
    return res.data;
  },
});

export class MovementReferenceConflictError extends Error {
  constructor(message: string, readonly referenceNumber: CreateMovementSchema["referenceNumber"]) {
    super(message);
  }
}

export class MovementResultUnavailableError extends Error {
  constructor(message = "No se pudo confirmar el movimiento.") {
    super(message);
  }
}

export function useCreateMovement() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: RetryableMovement) => {
      const res = await api.v1.movements.post(data).catch(() => null);
      if (!res?.response) throw new MovementResultUnavailableError();

      const { headers, status } = res.response;
      const matchingKey = headers.get(movementRequestKeyHeader) === data.idempotencyKey.toLowerCase();

      if (res.error) {
        const message = getApiErrorMessage(res.error, "No se pudo confirmar el movimiento.");
        if (headers.get(WORKSPACE_HEADER) === WORKSPACE_CHANGED) {
          throw new MovementResultUnavailableError(message);
        }
        if (!matchingKey || (status !== 400 && status !== 409)) {
          throw new MovementResultUnavailableError();
        }
        const warehouseError = getMovementWarehouseConflict(res.error);
        if (warehouseError) throw warehouseError;
        const detail = typeof res.error === "object" && "value" in res.error
          ? res.error.value
          : undefined;
        const selection = movementCatalogConflictSchema.safeParse(detail).data;
        if (status === 409 && selection &&
          data.items.some((item) => matchesMovementCatalogSelection(item, selection))) {
          throw new MovementCatalogConflictError(selection);
        }
        if (
          status === 409 && typeof detail === "object" && detail !== null &&
          "field" in detail && detail.field === "referenceNumber"
        ) {
          throw new MovementReferenceConflictError(message, data.referenceNumber);
        }
        throw new Error(message);
      }

      const movement = idParamsSchema.safeParse(res.data).data;
      if (!matchingKey || status !== 201 || !movement) {
        throw new MovementResultUnavailableError();
      }
      return movement;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["movements"] });
      queryClient.invalidateQueries({ queryKey: ["stocks"] });
      queryClient.invalidateQueries({ queryKey: ["lots"] });
      void refreshUnreadAlertCount(queryClient);
    },
    onError: () => {
      void queryClient.invalidateQueries({ queryKey: ["warehouses"] });
      void queryClient.invalidateQueries({ queryKey: ["products"] });
      void queryClient.invalidateQueries({ queryKey: ["product-variants"] });
      void queryClient.invalidateQueries({ queryKey: ["stocks", "balance"] });
      void queryClient.invalidateQueries({ queryKey: ["lots", "movement-options"] });
    },
  });
}
