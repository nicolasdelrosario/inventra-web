"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell } from "lucide-react";
import Link from "next/link";
import { createContext, type ReactNode, type RefObject, useContext, useEffect, useRef } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Routes } from "@/core/routes";
import { Permission } from "@/lib/rbac/permissions";
import { workspaceFetch } from "@/lib/workspace-session";
import { useRBACContext } from "@/models/auth/components/rbac-context";

const unreadAlertsKey = ["inventory-alerts", "unread-count"];

type AlertReadFocus = {
  button: HTMLButtonElement;
  contextId?: string;
  fallback: HTMLElement | null;
};

const AlertReadFocusContext = createContext<RefObject<AlertReadFocus | null> | null>(null);

export function useAlertReadFocus() {
  return useContext(AlertReadFocusContext);
}

export function RefreshUnreadAlerts({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const pendingFocus = useRef<AlertReadFocus | null>(null);

  useEffect(() => {
    const request = pendingFocus.current;
    pendingFocus.current = null;
    if (request && (
      document.activeElement === request.button ||
      (!request.button.isConnected && document.activeElement === document.body)
    )) {
      const alertLink = request.contextId
        ? document.getElementById(request.contextId)?.querySelector("a")
        : undefined;
      (alertLink ?? request.fallback)?.focus();
    }

    const filters = { queryKey: unreadAlertsKey };
    void queryClient.cancelQueries(filters).then(() =>
      queryClient.invalidateQueries(filters)
    );
  }, [queryClient, children]);

  return (
    <AlertReadFocusContext.Provider value={pendingFocus}>
      {children}
    </AlertReadFocusContext.Provider>
  );
}

export function NotificationLink() {
  const { session, canAll } = useRBACContext();
  const canView = canAll([Permission.READ_NOTIFICATIONS, Permission.READ_ALERT]);
  const { data } = useQuery({
    queryKey: [...unreadAlertsKey, session?.companyId, session?.userId],
    enabled: canView,
    staleTime: 0,
    queryFn: async ({ signal }): Promise<{ count: number }> => {
      const response = await workspaceFetch("/api/v1/inventory-alerts/unread-count", { signal });
      if (!response.ok) throw new Error("No se pudo consultar el contador de alertas");
      return response.json();
    },
  });

  if (!canView) return null;
  const unread = data?.count ?? 0;
  const label =
    unread === 0
      ? "Notificaciones"
      : `Notificaciones, ${unread} ${unread === 1 ? "alerta" : "alertas"} sin leer`;

  return (
    <Button asChild size="icon" variant="ghost" className="relative size-10">
      <Link href={Routes.notifications.path} aria-label={label}>
        <Bell aria-hidden="true" />
        {unread > 0 && (
          <Badge
            aria-hidden="true"
            className="absolute -right-1 top-0 h-4 min-w-4 px-1 text-[10px] tabular-nums"
          >
            {unread > 99 ? "99+" : unread}
          </Badge>
        )}
      </Link>
    </Button>
  );
}
