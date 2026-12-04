import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createQuery } from "react-query-kit";

import { getApiErrorMessage } from "@/lib/api-error";
import { api } from "@/lib/eden";
import { type CreateMovementSchema, inactiveMovementCatalogCode, type MovementLotOptions } from "@/models/movements/schemas";
import { getInactiveWarehouseDestinationError } from "@/models/warehouses/destination-conflict";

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

export class MovementCatalogConflictError extends Error {}

export function useCreateMovement() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: CreateMovementSchema) => {
      const res = await api.v1.movements.post(data);

      if (res.error) {
        const warehouseError = getInactiveWarehouseDestinationError(res.error);
        if (warehouseError) throw warehouseError;
        const message = getApiErrorMessage(res.error, "Error al crear movimiento");
        const detail = typeof res.error === "object" && "value" in res.error
          ? res.error.value
          : undefined;
        if (res.status === 409 && typeof detail === "object" && detail &&
          "code" in detail && detail.code === inactiveMovementCatalogCode) {
          throw new MovementCatalogConflictError(message);
        }
        if (
          res.status === 409 && typeof detail === "object" && detail !== null &&
          "field" in detail && detail.field === "referenceNumber"
        ) {
          throw new MovementReferenceConflictError(message, data.referenceNumber);
        }
        throw new Error(message);
      }

      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["movements"] });
      queryClient.invalidateQueries({ queryKey: ["stocks"] });
      queryClient.invalidateQueries({ queryKey: ["lots"] });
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
