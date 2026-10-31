import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createQuery } from "react-query-kit";

import { getApiErrorMessage } from "@/lib/api-error";
import { api } from "@/lib/eden";
import {
  CreateWarehouseSchema,
  UpdateWarehouseSchema,
} from "@/models/warehouses/schemas";

export const useWarehouses = createQuery({
  queryKey: ["warehouses"],
  fetcher: async () => {
    const res = await api.v1.warehouses.get();

    if (res.error) {
      throw new Error(
        getApiErrorMessage(res.error, "Error al obtener proveedores")
      );
    }

    return res.data;
  },
});

export function useCreateWarehouse() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: CreateWarehouseSchema) => {
      const res = await api.v1.warehouses.post(data);

      if (res.error) {
        throw new Error(
          getApiErrorMessage(res.error, "Error al crear el proveedor")
        );
      }

      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["warehouses"] });
    },
  });
}

export function useUpdateWarehouse() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      data,
    }: {
      id: string;
      data: UpdateWarehouseSchema;
    }) => {
      const res = await api.v1.warehouses({ id }).patch(data);

      if (res.error) {
        throw new Error(
          getApiErrorMessage(res.error, "Error al actualizar el proveedor")
        );
      }

      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["warehouses"] });
    },
  });
}

export function useDeleteWarehouses() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (ids: string[]) => {
      await Promise.all(
        ids.map(async (id) => {
          const res = await api.v1.warehouses({ id }).delete();

          if (res.error) {
            throw new Error(
              getApiErrorMessage(res.error, "Error al eliminar el proveedor")
            );
          }
        })
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["warehouses"] });
    },
  });
}
