import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createQuery } from "react-query-kit";

import { getApiErrorMessage } from "@/lib/api-error";
import { api } from "@/lib/eden";
import { MembershipSelectionChangedError } from "@/models/memberships/errors";
import { UpdateMemberSchema } from "@/models/memberships/schemas";

export const useMembers = createQuery({
  queryKey: ["members"],
  fetcher: async () => {
    const res = await api.v1.memberships.get();

    if (res.error)
      throw new Error(getApiErrorMessage(res.error, "Error al obtener miembros"));

    return res.data;
  },
});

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
      const res = await api.v1.memberships.bulk.delete({ ids });
      if (res.error) {
        const detail = typeof res.error === "object" && "value" in res.error
          ? res.error.value
          : undefined;
        if (res.status === 409 && typeof detail === "object" && detail &&
          "code" in detail && detail.code === MembershipSelectionChangedError.code) {
          throw new MembershipSelectionChangedError();
        }
        throw new Error(getApiErrorMessage(res.error, "No se pudieron quitar las membresías."));
      }
      if (res.status !== 204) throw new Error("No se pudo confirmar la baja.");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["members"] });
    },
  });
}
