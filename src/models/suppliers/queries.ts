import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createQuery } from "react-query-kit";

import { getApiErrorMessage } from "@/lib/api-error";
import { api } from "@/lib/eden";
import {
  CreateSupplierSchema,
  UpdateSupplierSchema,
} from "@/models/suppliers/schemas";

export const useSuppliers = createQuery({
  queryKey: ["suppliers"],
  fetcher: async () => {
    const res = await api.v1.suppliers.get();

    if (res.error) {
      throw new Error(
        getApiErrorMessage(res.error, "Error al obtener categorías")
      );
    }

    return res.data;
  },
});

export function useCreateSupplier() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: CreateSupplierSchema) => {
      const res = await api.v1.suppliers.post(data);

      if (res.error) {
        throw new Error(
          getApiErrorMessage(res.error, "Error al crear el proveedor")
        );
      }

      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["suppliers"] });
    },
  });
}

export function useUpdateSupplier() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      data,
    }: {
      id: string;
      data: UpdateSupplierSchema;
    }) => {
      const res = await api.v1.suppliers({ id }).patch(data);

      if (res.error) {
        throw new Error(
          getApiErrorMessage(res.error, "Error al actualizar el proveedor")
        );
      }

      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["suppliers"] });
    },
  });
}

export function useDeleteSuppliers() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (ids: string[]) => {
      await Promise.all(
        ids.map(async (id) => {
          const res = await api.v1.suppliers({ id }).delete();

          if (res.error) {
            throw new Error(
              getApiErrorMessage(res.error, "Error al eliminar el proveedor")
            );
          }
        })
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["suppliers"] });
    },
  });
}
