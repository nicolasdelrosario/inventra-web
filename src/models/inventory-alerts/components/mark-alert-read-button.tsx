"use client";

import { useRouter } from "next/navigation";
import { useId, useRef, useState, useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Permission } from "@/lib/rbac/permissions";
import {
  WORKSPACE_CHANGED,
  WORKSPACE_HEADER,
  workspaceFetch,
} from "@/lib/workspace-session";
import { useRBACContext } from "@/models/auth/components/rbac-context";
import { useAlertReadFocus } from "@/models/inventory-alerts/components/notification-link";

type Props = {
  alert?: { id: string; lastTriggeredAt: string; contextId: string };
  filteredByType?: boolean;
};

export function MarkAlertReadButton({ alert, filteredByType = false }: Props) {
  const router = useRouter();
  const { canAll } = useRBACContext();
  const pendingFocus = useAlertReadFocus();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const errorId = useId();
  const actionLabel = alert
    ? "Marcar como leída"
    : filteredByType ? "Marcar todos los tipos como leídos" : "Marcar todas como leídas";

  if (!canAll([Permission.READ_ALERT, Permission.READ_NOTIFICATIONS])) return null;

  function refreshAlerts(contextId?: string) {
    const button = buttonRef.current;
    if (button && document.activeElement === button) {
      const feed = button.closest<HTMLElement>("[data-alert-feed]");
      const fallback = feed?.querySelector<HTMLElement>('[aria-current="true"]') ?? feed;
      if (pendingFocus) {
        pendingFocus.current = { button, contextId, fallback };
      } else {
        fallback?.focus();
      }
    }
    startTransition(() => router.refresh());
  }

  function markRead() {
    if (isPending) return;
    startTransition(async () => {
      setError(null);
      try {
        const action = alert ? `${alert.id}/read` : "read-all";
        const response = await workspaceFetch(`/api/v1/inventory-alerts/${action}`, {
          method: "POST",
          ...(alert && {
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ expectedLastTriggeredAt: alert.lastTriggeredAt }),
          }),
        });
        if (response.headers.get(WORKSPACE_HEADER) === WORKSPACE_CHANGED) return;
        if (alert && response.status === 409) {
          toast("La alerta cambió. Revisa las notificaciones actualizadas.");
          refreshAlerts();
          return;
        }
        if (response.status !== 204) throw new Error("No se pudo guardar la lectura");
        toast.success(alert ? "Alerta marcada como leída." : "Alertas activas marcadas como leídas.");
        refreshAlerts(alert?.contextId);
      } catch {
        setError("No se pudo guardar la lectura. Inténtalo de nuevo.");
      }
    });
  }

  return (
    <div className="grid justify-items-end gap-1">
      {error && (
        <p id={errorId} role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Button
        ref={buttonRef}
        type="button"
        size="sm"
        variant="outline"
        aria-describedby={[alert?.contextId, error ? errorId : null].filter(Boolean).join(" ") || undefined}
        onClick={markRead}
        aria-disabled={isPending || undefined}
      >
        {isPending ? "Guardando…" : actionLabel}
      </Button>
    </div>
  );
}
