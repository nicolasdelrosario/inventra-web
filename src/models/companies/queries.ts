"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { createQuery } from "react-query-kit";

import { UserRole } from "@/core/constants";
import { Routes } from "@/core/routes";
import { api } from "@/lib/eden";
import {
  CreateCompanySchema,
  UpdateCompanySchema,
} from "@/models/companies/schemas";

export const useMembers = createQuery({
  queryKey: ["members"],
  fetcher: async () => {
    const res = await api.v1.companies.get();

    if (res.error) {
      throw new Error(
        res.error.value?.message ?? "Error al obtener categorías"
      );
    }

    return res.data;
  },
});

export function useMyCompanies() {
  return useQuery({
    queryKey: ["companies", "mine"],
    queryFn: async () => {
      const res = await api.v1.auth["mis-empresas"].get();

      if (res.error) {
        throw new Error("Error al cargar empresas");
      }

      return res.data;
    },
    staleTime: 2 * 60 * 1000,
  });
}

export function useCreateCompany() {
  const router = useRouter();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: CreateCompanySchema) => {
      const res = await api.v1.companies.post(data);

      if (res.error) {
        throw new Error(res.error.value?.message ?? "Error al crear empresa");
      }

      return res.data;
    },
    onSuccess: async (company) => {
      const switchRes = await api.v1.auth["cambiar-empresa"].post({
        companyId: company.id,
      });

      if (switchRes.error) throw new Error("Error al activar la empresa");

      queryClient.clear();
      router.push(Routes.dashboard.path);
    },
  });
}

export function useUpdateCompany() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: UpdateCompanySchema) => {
      const res = await api.v1.companies["mi-empresa"].patch(data);

      if (res.error) {
        throw new Error(
          res.error.value?.message ?? "Error al actualizar empresa"
        );
      }

      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["companies"] });
    },
  });
}

export function useChangeMemberRole() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      userId,
      role,
    }: {
      userId: string;
      role: UserRole;
    }) => {
      const res = await api.v1.companies["mi-empresa"]
        .miembros({ userId })
        .rol.patch({ role });
      if (res.error) {
        throw new Error(res.error.value?.message ?? "Error al cambiar rol");
      }
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["members"] });
    },
  });
}

export function useDeactivateMembers() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (ids: string[]) => {
      await Promise.all(
        ids.map(async (userId) => {
          const res = await api.v1.companies["mi-empresa"]
            .miembros({ userId })
            .desactivar.patch();

          if (res.error) {
            throw new Error(
              res.error.value?.message ?? "Error al desactivar miembro"
            );
          }

          return res.data;
        })
      );
    },

    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["members"] });
    },
  });
}
