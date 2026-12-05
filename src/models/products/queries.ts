import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createQuery } from "react-query-kit";

import { getApiErrorMessage } from "@/lib/api-error";
import { api } from "@/lib/eden";
import {
  CreateProductSchema,
  ProductOptionsQuery,
  UpdateProductSchema,
} from "@/models/products/schemas";

export const useProducts = createQuery({
  queryKey: ["products"],
  fetcher: async () => {
    const res = await api.v1.products.get();

    if (res.error) {
      throw new Error(getApiErrorMessage(res.error, "Error al obtener productos"));
    }

    return res.data;
  },
});

export const useProductOptions = createQuery({
  queryKey: ["products", "options"],
  fetcher: async (query: ProductOptionsQuery, { signal }) => {
    const res = await api.v1.products.options.get({ query, fetch: { signal } });
    if (res.error) {
      throw new Error(getApiErrorMessage(res.error, "Error al buscar productos"));
    }
    return res.data;
  },
});

export function useCreateProduct() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: CreateProductSchema) => {
      const res = await api.v1.products.post(data);

      if (res.error) {
        throw new Error(getApiErrorMessage(res.error, "Error al crear producto"));
      }

      return res.data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["products"] }),
  });
}

export function useUpdateProduct() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      data,
    }: {
      id: string;
      data: UpdateProductSchema;
    }) => {
      const res = await api.v1.products({ id }).patch(data);

      if (res.error) {
        throw new Error(
          getApiErrorMessage(res.error, "Error al actualizar producto")
        );
      }

      return res.data;
    },
    onSuccess: () => Promise.all([
      queryClient.invalidateQueries({ queryKey: ["products"] }),
      queryClient.invalidateQueries({ queryKey: ["product-variants"] }),
    ]),
  });
}

export function useDeleteProducts() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (ids: string[]) => {
      const res = await api.v1.products.bulk.delete({ ids });
      if (res.error) {
        throw new Error(getApiErrorMessage(res.error, "Error al eliminar los productos seleccionados"));
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
    },
  });
}
