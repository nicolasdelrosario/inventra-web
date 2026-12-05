import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createQuery } from "react-query-kit";

import { getApiErrorMessage } from "@/lib/api-error";
import { api } from "@/lib/eden";
import type {
  CreateProductSupplierSchema,
  UpdateProductSupplierSchema,
} from "@/models/product-suppliers/schemas";

export const useAvailableProductSuppliers = createQuery({
  queryKey: ["product-suppliers", "available"],
  fetcher: async (productId: string, { signal }) => {
    const res = await api.v1["product-suppliers"]({ id: productId }).options.get({ fetch: { signal } });
    if (res.error) throw new Error(getApiErrorMessage(res.error, "No se pudieron cargar los proveedores disponibles"));
    return res.data;
  },
  staleTime: 0,
  retry: false,
});

export function useCreateProductSupplier() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      productId,
      data,
    }: {
      productId: string;
      data: CreateProductSupplierSchema;
    }) => {
      const res = await api.v1["product-suppliers"]({
        id: productId,
      }).post(data);

      if (res.error)
        throw new Error(
          getApiErrorMessage(res.error, "Error al agregar proveedor")
        );

      return res.data;
    },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["product-suppliers"] }),
  });
}

export function useUpdateProductSupplier() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      productSupplierId,
      data,
    }: {
      productSupplierId: string;
      data: UpdateProductSupplierSchema;
    }) => {
      const res = await api.v1["product-suppliers"]({
        id: productSupplierId,
      }).patch(data);

      if (res.error)
        throw new Error(
          getApiErrorMessage(res.error, "Error al actualizar proveedor")
        );

      return res.data;
    },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["product-suppliers"] }),
  });
}

export function useDeleteProductSuppliers() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (ids: string[]) => {
      const res = await api.v1["product-suppliers"].bulk.delete({ ids });
      if (res.error)
        throw new Error(
          getApiErrorMessage(res.error, "No se pudo desvincular la selección de proveedores")
        );
    },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["product-suppliers"] }),
  });
}
