"use client";

import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/eden";
import { Routes } from "@/core/routes";

import { CreateCompanySchema } from "@/models/companies/schemas";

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
