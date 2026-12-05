import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createQuery } from "react-query-kit";

import { getApiErrorMessage } from "@/lib/api-error";
import { api } from "@/lib/eden";
import { ProductVariantCombinationConflictError } from "@/models/product-variants/combination-conflict";
import { ProductVariantRevisionConflictError } from "@/models/product-variants/revision-conflict";
import {
  BulkCreateProductVariantsSchema,
  CreateProductVariantSchema,
  UpdateProductVariantSchema,
} from "@/models/product-variants/schemas";

export const useProductVariantsOptions = createQuery({
  queryKey: ["product-variants"],
  fetcher: async (
    { id, ...query }: { id: string; warehouseId?: string; selectedId?: string; includeInactive?: "true" },
    { signal }
  ) => {
    const res = await api.v1["product-variants"]({ id }).get({ query, fetch: { signal } });

    if (res.error)
      throw new Error(
        getApiErrorMessage(res.error, "Error al obtener variantes de producto")
      );

    return res.data;
  },
});

export const useVariantGenerationPreview = createQuery({
  queryKey: ["variant-generation-preview"],
  fetcher: async ({ id }: { id: string }, { signal }) => {
    const res = await api.v1["product-variants"]({ id }).generate.get({ fetch: { signal, cache: "no-store" } });
    if (res.error) throw new Error(getApiErrorMessage(res.error, "No se pudieron cargar las combinaciones."));
    return res.data;
  },
});

export function useCreateProductVariant() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      data,
    }: {
      id: string;
      data: CreateProductVariantSchema;
    }) => {
      const res = await api.v1["product-variants"]({ id }).post(data);

      if (res.error)
        throw new Error(
          getApiErrorMessage(res.error, "Error al crear variante de producto")
        );

      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["product-variants"] });
    },
  });
}

export function useBulkCreateProductVariants() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      data,
    }: {
      id: string;
      data: BulkCreateProductVariantsSchema;
    }) => {
      const res = await api.v1["product-variants"]({ id }).generate.post(data);

      if (res.error) {
        const detail = typeof res.error === "object" && "value" in res.error ? res.error.value : undefined;
        if (detail && typeof detail === "object" && "code" in detail && detail.code === ProductVariantCombinationConflictError.code) {
          throw new ProductVariantCombinationConflictError(getApiErrorMessage(res.error, "Actualiza la lista de combinaciones pendientes."));
        }
        throw new Error(
          getApiErrorMessage(res.error, "Error al generar variantes de producto")
        );
      }

      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["product-variants"] });
    },
  });
}

export function useUpdateProductVariant() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      data,
    }: {
      id: string;
      data: UpdateProductVariantSchema;
    }) => {
      const res = await api.v1["product-variants"]({ id }).patch(data);

      if (res.error) {
        const detail = typeof res.error === "object" && "value" in res.error ? res.error.value : undefined;
        if (detail && typeof detail === "object" && "code" in detail && detail.code === ProductVariantRevisionConflictError.code) {
          throw new ProductVariantRevisionConflictError();
        }
        throw new Error(
          getApiErrorMessage(res.error, "Error al actualizar variante de producto")
        );
      }

      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["product-variants"] });
    },
  });
}

export function useDeleteProductVariants() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (ids: string[]) => {
      const res = await api.v1["product-variants"].bulk.delete({ ids });

      if (res.error)
        throw new Error(
          getApiErrorMessage(res.error, "Error al eliminar las variantes seleccionadas")
        );

      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["product-variants"] });
    },
  });
}
