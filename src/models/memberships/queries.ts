import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createQuery } from "react-query-kit";

import { getApiErrorMessage } from "@/lib/api-error";
import { api } from "@/lib/eden";
import {
  CreateMemberSchema,
  UpdateMemberSchema,
} from "@/models/memberships/schemas";

export const useMembers = createQuery({
  queryKey: ["members"],
  fetcher: async () => {
    const res = await api.v1.memberships.get();

    if (res.error)
      throw new Error(getApiErrorMessage(res.error, "Error al obtener miembros"));

    return res.data;
  },
});

export function useCreateMember() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: CreateMemberSchema) => {
      const res = await api.v1.memberships.post(data);

      if (res.error)
        throw new Error(getApiErrorMessage(res.error, "Error al crear miembro"));

      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["members"] });
    },
  });
}

export function useUpdateMember() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      data,
    }: {
      id: string;
      data: UpdateMemberSchema;
    }) => {
      const res = await api.v1.memberships({ id }).patch(data);

      if (res.error)
        throw new Error(
          getApiErrorMessage(res.error, "Error al actualizar miembro")
        );

      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["members"] });
    },
  });
}

export function useDeleteMembers() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (ids: string[]) => {
      await Promise.all(
        ids.map(async (id) => {
          const res = await api.v1.memberships({ id }).delete();
          if (res.error)
            throw new Error(
              getApiErrorMessage(res.error, "Error al eliminar miembro")
            );
        })
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["members"] });
    },
  });
}
