import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createQuery } from "react-query-kit";

import { getApiErrorMessage } from "@/lib/api-error";
import { api } from "@/lib/eden";
import {
  CustomFieldDefinitionsChangedError,
  getCustomFieldDefinitionsChangedError,
} from "@/models/custom-fields/definition-conflict";
import { useProductCustomFieldDefinitions } from "@/models/custom-fields/queries";
import { refreshUnreadAlertCount } from "@/models/inventory-alerts/unread-count";
import { ProductRevisionConflictError } from "@/models/products/revision-conflict";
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
        throw getCustomFieldDefinitionsChangedError(res.error) ??
          new Error(getApiErrorMessage(res.error, "Error al crear producto"));
      }

      return res.data;
    },
    onSuccess: () => {
      void refreshUnreadAlertCount(queryClient);
      return queryClient.invalidateQueries({ queryKey: ["products"] });
    },
    onError: (error) => {
      if (error instanceof CustomFieldDefinitionsChangedError) {
        return queryClient.invalidateQueries({ queryKey: useProductCustomFieldDefinitions.getKey() });
      }
    },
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
        const detail = typeof res.error === "object" && "value" in res.error ? res.error.value : undefined;
        if (detail && typeof detail === "object" && "code" in detail && detail.code === ProductRevisionConflictError.code) {
          throw new ProductRevisionConflictError();
        }
        throw getCustomFieldDefinitionsChangedError(res.error) ?? new Error(
          getApiErrorMessage(res.error, "Error al actualizar producto")
        );
      }

      return res.data;
    },
    onSuccess: () => {
      void refreshUnreadAlertCount(queryClient);
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: ["products"] }),
        queryClient.invalidateQueries({ queryKey: ["product-variants"] }),
      ]);
    },
    onError: (error) => {
      if (error instanceof CustomFieldDefinitionsChangedError) {
        return queryClient.invalidateQueries({ queryKey: useProductCustomFieldDefinitions.getKey() });
      }
    },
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
      void refreshUnreadAlertCount(queryClient);
    },
  });
}
