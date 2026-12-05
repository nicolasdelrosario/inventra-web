"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";

import { Routes } from "@/core/routes";
import { getApiErrorMessage } from "@/lib/api-error";
import { api } from "@/lib/eden";
import { announceSessionChange } from "@/lib/workspace-session";
import { LoginSchema } from "@/models/auth/schemas";

export function useLogin(returnTo?: string) {
  const router = useRouter();

  return useMutation({
    mutationFn: async (data: LoginSchema) => {
      const res = await api.v1.auth.login.post(data);

      if (res.error)
        throw new Error(res.error.value?.message ?? "Credenciales inválidas");

      return res.data;
    },
    onSuccess: (data) => {
      announceSessionChange();

      if (returnTo?.startsWith(`${Routes.acceptInvitation.path}?token=`)) {
        router.push(returnTo);
      } else if (data.companiesCount === 0) {
        router.push(Routes.createCompany.path);
      } else if (data.companiesCount === 1) {
        router.push(Routes.dashboard.path);
      } else {
        router.push(Routes.selectWorkspace.path);
      }
    },
  });
}

export function useLogout(invitationToken?: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      const response = await api.v1.auth.logout.post();

      if (response.error) throw response.error;
    },
    onSuccess: () => {
      queryClient.clear();
      announceSessionChange();
      window.location.replace(invitationToken
        ? `${Routes.acceptInvitation.path}?${new URLSearchParams({ token: invitationToken })}`
        : Routes.login.path);
    },
  });
}

export function useSwitchCompany() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (companyId: string) => {
      const res = await api.v1.auth["switch-company"]
        .post({ companyId })
        .catch(() => null);

      if (!res || res.error) {
        const fallback = "No se pudo cambiar de empresa.";
        throw new Error(
          res?.response ? getApiErrorMessage(res.error, fallback) : fallback
        );
      }

      return res.data;
    },
    onSuccess: () => {
      queryClient.clear();
      announceSessionChange();
      window.location.replace(Routes.dashboard.path);
    },
  });
}
