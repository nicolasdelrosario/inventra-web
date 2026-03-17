"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/eden";

import { LoginSchema } from "./schemas";

export function useLogin() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: LoginSchema) => {
      const res = await api.v1.auth["iniciar-sesion"].post(data);

      if (res.error) {
        throw new Error(res.error.value?.message ?? "Credenciales inválidas");
      }

      return res.data;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["auth"],
      });
    },
  });
}

export function useAuth() {
  return useQuery({
    queryKey: ["auth"],
    queryFn: async () => {
      const res = await api.v1.auth.me.get();

      if (res.error) {
        throw new Error("No autenticado");
      }

      return res.data;
    },
    staleTime: 5 * 60 * 1000,
  });
}
