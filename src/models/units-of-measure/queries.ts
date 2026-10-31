import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createQuery } from "react-query-kit";

import { getApiErrorMessage } from "@/lib/api-error";
import { api } from "@/lib/eden";
import {
  CreateUnitOfMeasureSchema,
  UpdateUnitOfMeasureSchema,
} from "@/models/units-of-measure/schemas";

export const useUnitsOfMeasure = createQuery({
  queryKey: ["units-of-measure"],
  fetcher: async () => {
    const res = await api.v1["units-of-measure"].get();

    if (res.error) {
      throw new Error(
        getApiErrorMessage(res.error, "Error al obtener unidades de medida")
      );
    }

    return res.data;
  },
});

export function useCreateUnitOfMeasure() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: CreateUnitOfMeasureSchema) => {
      const res = await api.v1["units-of-measure"].post(data);

      if (res.error) {
        throw new Error(
          getApiErrorMessage(res.error, "Error al crear unidad de medida")
        );
      }

      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["units-of-measure"] });
    },
  });
}

export function useUpdateUnitOfMeasure() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      data,
    }: {
      id: string;
      data: UpdateUnitOfMeasureSchema;
    }) => {
      const res = await api.v1["units-of-measure"]({ id }).patch(data);

      if (res.error) {
        throw new Error(
          getApiErrorMessage(res.error, "Error al actualizar la unidad de medida")
        );
      }

      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["units-of-measure"] });
    },
  });
}

export function useDeleteUnitsOfMeasure() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (ids: string[]) => {
      await Promise.all(
        ids.map(async (id) => {
          const res = await api.v1["units-of-measure"]({ id }).delete();

          if (res.error) {
            throw new Error(
              getApiErrorMessage(res.error, "Error al eliminar la unidad de medida")
            );
          }
        })
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["units-of-measure"] });
    },
  });
}
