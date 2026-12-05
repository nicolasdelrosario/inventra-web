"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Routes } from "@/core/routes";
import { getApiErrorMessage } from "@/lib/api-error";
import { announceSessionChange } from "@/lib/workspace-session";

const unavailable = "No se pudo iniciar la demo. Inténtalo de nuevo.";

export function StartDemoButton() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function startDemo() {
    setPending(true);
    setError("");
    const response = await fetch("/api/v1/demo/start", {
      method: "POST",
    }).catch(() => null);
    if (response?.ok) {
      announceSessionChange();
      window.location.replace(Routes.dashboard.path);
      return;
    }

    const seconds = Number(response?.headers.get("retry-after"));
    if (response?.status === 429 && Number.isFinite(seconds) && seconds > 0) {
      const minutes = Math.ceil(seconds / 60);
      setError(
        `Alcanzaste el límite de demos. Vuelve a intentar en ${minutes} ${minutes === 1 ? "minuto" : "minutos"}.`
      );
    } else {
      const body: unknown = await response?.json().catch(() => null);
      setError(getApiErrorMessage(body, unavailable));
    }
    setPending(false);
  }

  return (
    <div>
      <Button
        className="h-11 w-full hover:bg-primary/90 sm:w-auto"
        size="lg"
        onClick={startDemo}
        disabled={pending}
      >
        {pending ? "Preparando tu espacio…" : "Iniciar demo"}
      </Button>
      <p role="status" className="text-sm text-destructive not-empty:mt-3">
        {error}
      </p>
    </div>
  );
}
