import { useMutation, useQueryClient } from "@tanstack/react-query";

import { getApiErrorMessage } from "@/lib/api-error";
import { api } from "@/lib/eden";
import type {
  CreateProductSupplierSchema,
  UpdateProductSupplierSchema,
} from "@/models/product-suppliers/schemas";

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
      await Promise.all(
        ids.map((productSupplierId) =>
          api.v1["product-suppliers"]({ id: productSupplierId }).delete()
        )
      );
    },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["product-suppliers"] }),
  });
}

// export function useDeleteProductSupplier(productId: string) {
//   const queryClient = useQueryClient();

//   return useMutation({
//     mutationFn: async (id: string) => {
//       const res = await api.v1
//         .products({ id: productId })
//         .suppliers({ supplierId: id })
//         .delete();

//       if (res.error)
//         throw new Error(
//           res.error.value?.message ?? "Error al eliminar proveedor"
//         );
//     },

//     onSuccess: () =>
//       queryClient.invalidateQueries({ queryKey: queryKey(productId) }),
//   });
// }
