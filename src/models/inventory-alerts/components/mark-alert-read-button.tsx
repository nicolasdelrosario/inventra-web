"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Permission } from "@/lib/rbac/permissions";
import {
  WORKSPACE_CHANGED,
  WORKSPACE_HEADER,
  workspaceFetch,
} from "@/lib/workspace-session";
import { useRBACContext } from "@/models/auth/components/rbac-context";

type Props = { alert?: { id: string; lastTriggeredAt: string; contextId: string } };

export function MarkAlertReadButton({ alert }: Props) {
  const router = useRouter();
  const { canAll } = useRBACContext();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  if (!canAll([Permission.READ_ALERT, Permission.READ_NOTIFICATIONS])) return null;

  function markRead() {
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
          startTransition(() => router.refresh());
          return;
        }
        if (!response.ok) throw new Error("No se pudo guardar la lectura");
        startTransition(() => router.refresh());
      } catch {
        setError("No se pudo guardar la lectura. Inténtalo de nuevo.");
      }
    });
  }

  return (
    <div className="grid justify-items-end gap-1">
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Button
        type="button"
        size="sm"
        variant="outline"
        aria-describedby={alert?.contextId}
        onClick={markRead}
        disabled={isPending}
      >
        {isPending ? "Guardando…" : alert ? "Marcar como leída" : "Marcar todas como leídas"}
      </Button>
    </div>
  );
}
