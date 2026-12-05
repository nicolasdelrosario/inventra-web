"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";

import { Routes } from "@/core/routes";
import { getApiErrorMessage } from "@/lib/api-error";
import { api } from "@/lib/eden";
import { announceSessionChange, readAuthenticatedSession } from "@/lib/workspace-session";
import { companySwitchConfirmationSchema, loginConfirmationSchema, type LoginSchema } from "@/models/auth/schemas";

export function useLogin(returnTo?: string) {
  const router = useRouter();

  return useMutation({
    mutationFn: async (data: LoginSchema) => {
      const unconfirmed = "No se pudo confirmar el inicio de sesión. Inténtalo de nuevo.";
      const res = await api.v1.auth.login.post(data).catch(() => null);
      if (!res || res.status >= 500) throw new Error(unconfirmed);
      if (res.error) throw new Error(getApiErrorMessage(res.error, "Credenciales inválidas"));

      const confirmation = loginConfirmationSchema.safeParse(res.data).data;
      if (res.status !== 200 || !confirmation) throw new Error(unconfirmed);
      const session = await readAuthenticatedSession().catch(() => null);
      const singleCompany = confirmation.companiesCount === 1;
      if (!session || session.userId !== confirmation.user.userId ||
        session.email.toLowerCase() !== data.email.trim().toLowerCase() ||
        session.email !== confirmation.user.email ||
        Boolean(session.companyId) !== singleCompany || Boolean(session.role) !== singleCompany) {
        throw new Error(unconfirmed);
      }
      return confirmation;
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
      if (response.status !== 204 || await readAuthenticatedSession() !== null) {
        throw new Error("No se pudo confirmar el cierre de sesión.");
      }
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

      const unconfirmed = "No se pudo confirmar el cambio de empresa. Puedes volver a intentarlo.";
      const confirmed = companySwitchConfirmationSchema.safeParse(res.data).data;
      if (res.status !== 200 || confirmed?.companyId !== companyId) throw new Error(unconfirmed);
      const session = await readAuthenticatedSession().catch(() => null);
      if (!session || session.companyId !== companyId || session.userId !== confirmed.userId || session.role !== confirmed.role) {
        throw new Error(unconfirmed);
      }
    },
    onSuccess: () => {
      queryClient.clear();
      announceSessionChange();
      window.location.replace(Routes.dashboard.path);
    },
  });
}
