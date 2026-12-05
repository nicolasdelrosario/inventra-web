import { useMutation, useQueryClient } from "@tanstack/react-query";

import { getApiErrorMessage } from "@/lib/api-error";
import { api } from "@/lib/eden";
import {
  CreateSupplierSchema,
  UpdateSupplierSchema,
} from "@/models/suppliers/schemas";

export class SupplierCreateUnconfirmedError extends Error {
  constructor() {
    super("No se pudo confirmar el alta. Revisa el listado antes de volver a crear el proveedor.");
  }
}

export function useCreateSupplier() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: CreateSupplierSchema) => {
      const res = await api.v1.suppliers.post(data);

      if (!res.response) {
        throw new SupplierCreateUnconfirmedError();
      }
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

      if (!res.response) {
        throw new Error("No se pudo confirmar el guardado de los cambios.");
      }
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
      const res = await api.v1.suppliers.bulk.delete({ ids });
      if (res.error) {
        throw new Error(
          getApiErrorMessage(res.error, "Error al eliminar los proveedores seleccionados")
        );
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["suppliers"] });
    },
  });
}
