"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Permission } from "@/lib/rbac/permissions";
import { useRBACContext } from "@/models/auth/components/rbac-context";

export function MarkAlertReadButton({ alertId }: { alertId?: string }) {
  const router = useRouter();
  const { can } = useRBACContext();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  if (!can(Permission.READ_NOTIFICATIONS)) return null;

  function markRead() {
    startTransition(async () => {
      setError(null);
      try {
        const action = alertId ? `${alertId}/read` : "read-all";
        const response = await fetch(`/api/v1/inventory-alerts/${action}`, {
          method: "POST",
        });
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
        onClick={markRead}
        disabled={isPending}
      >
        {isPending ? "Guardando…" : alertId ? "Marcar como leída" : "Marcar todas como leídas"}
      </Button>
    </div>
  );
}
