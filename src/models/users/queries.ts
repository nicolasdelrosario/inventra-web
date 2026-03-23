import { useMutation, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/eden";

import { CreateUserSchema, UpdateUserSchema } from "./schemas";

export function useCreateUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: CreateUserSchema) => {
      const res = await api.v1.users.post(data);

      if (res.error) {
        throw new Error(res.error.value?.message ?? "Error al crear usuario");
      }

      return res.data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["users"] }),
  });
}

export function useUpdateUser(userId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: UpdateUserSchema) => {
      const res = await api.v1.users({ userId }).patch(data);

      if (res.error) {
        throw new Error(
          res.error.value?.message ?? "Error al actualizar usuario"
        );
      }

      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
    },
  });
}

export function useDeleteUsers() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (ids: string[]) => {
      await Promise.all(
        ids.map(async (userId) => {
          const res = await api.v1.users({ userId }).delete();
          if (res.error) {
            throw new Error(
              res.error.value?.message ?? "Error al eliminar usuario"
            );
          }
        })
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
    },
  });
}
