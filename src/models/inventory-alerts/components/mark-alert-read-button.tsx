"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";

export function MarkAlertReadButton({ alertId }: { alertId: string }) {
  const router = useRouter();
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function markRead() {
    setIsPending(true);
    setError(null);
    try {
      const response = await fetch(`/api/v1/inventory-alerts/${alertId}/read`, {
        method: "POST",
      });
      if (!response.ok) throw new Error("No se pudo marcar como leída");
      router.refresh();
    } catch {
      setError("No se pudo marcar como leída. Inténtalo de nuevo.");
    } finally {
      setIsPending(false);
    }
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
        {isPending ? "Guardando…" : "Marcar como leída"}
      </Button>
    </div>
  );
}
