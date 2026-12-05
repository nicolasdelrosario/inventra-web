"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { getApiErrorMessage } from "@/lib/api-error";
import { api } from "@/lib/eden";
import {
  CreateCompanySchema,
  UpdateCompanySchema,
} from "@/models/companies/schemas";

export function useCreateCompany() {
  return useMutation({
    mutationFn: async (data: CreateCompanySchema) => {
      const res = await api.v1.companies.post(data).catch(() => null);
      if (!res || res.error) {
        const fallback = "No se pudo crear la empresa.";
        throw new Error(
          res?.response ? getApiErrorMessage(res.error, fallback) : fallback
        );
      }

      return res.data;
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
