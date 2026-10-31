import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createQuery } from "react-query-kit";

import { getApiErrorMessage } from "@/lib/api-error";
import { api } from "@/lib/eden";
import {
  CreateProductOptionSchema,
  UpdateProductOptionSchema,
} from "@/models/product-options/schemas";

export const useProductOptions = createQuery({
  queryKey: ["product-options"],
  fetcher: async ({ id }: { id: string }) => {
    const res = await api.v1["product-options"]({ id }).get();

    if (res.error)
      throw new Error(
        getApiErrorMessage(res.error, "Error al obtener opciones del producto")
      );

    return res.data;
  },
});

export function useCreateProductOption() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      data,
    }: {
      id: string;
      data: CreateProductOptionSchema;
    }) => {
      const res = await api.v1["product-options"]({ id }).post(data);

      if (res.error)
        throw new Error(getApiErrorMessage(res.error, "Error al crear opción"));

      return res.data;
    },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["product-options"] }),
  });
}

export function useUpdateProductOption() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      data,
    }: {
      id: string;
      data: UpdateProductOptionSchema;
    }) => {
      const res = await api.v1["product-options"]({ id }).patch(data);

      if (res.error)
        throw new Error(
          getApiErrorMessage(res.error, "Error al actualizar opción")
        );

      return res.data;
    },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["product-options"] }),
  });
}

export function useDeleteProductsOption() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (ids: string[]) => {
      await Promise.all(
        ids.map(async (id) => {
          const res = await api.v1["product-options"]({ id }).delete();

          if (res.error)
            throw new Error(
              getApiErrorMessage(res.error, "Error al eliminar opción")
            );

          return res.data;
        })
      );
    },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["product-options"] }),
  });
}
