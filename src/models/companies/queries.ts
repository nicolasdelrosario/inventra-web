"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { getApiErrorMessage } from "@/lib/api-error";
import { api } from "@/lib/eden";
import {
  CreateCompanySchema,
  createCompanySchema,
  ONBOARDING_COMPANY_AVAILABLE,
  UpdateCompanySchema,
} from "@/models/companies/schemas";

export function useCreateFirstCompany() {
  return useMutation({
    mutationFn: async (data: CreateCompanySchema) => {
      const res = await api.v1.companies.onboarding.post(data).catch(() => null);
      if (!res?.response || res.response.status >= 500) {
        throw new Error("No se pudo confirmar la creación. Puedes volver a intentarlo.");
      }

      if (!res.error) return res.data;
      const detail = res.error.value;
      if (
        res.response.status === 409 &&
        typeof detail === "object" && detail !== null &&
        "code" in detail && detail.code === ONBOARDING_COMPANY_AVAILABLE
      ) {
        return null;
      }
      throw new Error(getApiErrorMessage(res.error, "No se pudo crear la empresa."));
    },
  });
}

export function useUpdateCompany() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: UpdateCompanySchema) => {
      const res = await api.v1.companies["my-company"].patch(data).catch(() => null);
      const fallback = "No se pudo confirmar el guardado. Puedes volver a intentarlo.";

      if (!res || res.error) {
        throw new Error(
          res?.response ? getApiErrorMessage(res.error, fallback) : fallback
        );
      }

      const saved = createCompanySchema.safeParse(res.data);
      if (!saved.success) throw new Error(fallback);
      return saved.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["companies"] });
    },
  });
}
