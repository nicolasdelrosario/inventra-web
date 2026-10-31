"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";

import { Routes } from "@/core/routes";
import { getApiErrorMessage } from "@/lib/api-error";
import { api } from "@/lib/eden";
import {
  CreateCompanySchema,
  UpdateCompanySchema,
} from "@/models/companies/schemas";

export function useMyCompanies() {
  return useQuery({
    queryKey: ["companies", "mine"],
    queryFn: async () => {
      const res = await api.v1.auth["my-companies"].get();

      if (res.error) throw new Error("Error al cargar empresas");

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

      if (res.error)
        throw new Error(getApiErrorMessage(res.error, "Error al crear empresa"));

      return res.data;
    },
    onSuccess: async (company) => {
      const res = await api.v1.auth["switch-company"].post({
        companyId: company.id,
      });

      if (res.error)
        throw new Error(
          getApiErrorMessage(res.error, "Error al activar la empresa")
        );

      queryClient.clear();
      router.push(Routes.dashboard.path);
    },
  });
}

export function useUpdateCompany() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: UpdateCompanySchema) => {
      const res = await api.v1.companies["my-company"].patch(data);

      if (res.error)
        throw new Error(
          getApiErrorMessage(res.error, "Error al actualizar empresa")
        );

      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["companies"] });
    },
  });
}
