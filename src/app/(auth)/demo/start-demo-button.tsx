"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";

export function StartDemoButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function startDemo() {
    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/v1/demo/start", {
        method: "POST",
      });
      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as {
          message?: string;
        } | null;
        throw new Error(body?.message ?? "No se pudo iniciar la demo.");
      }
      router.replace("/dashboard");
      router.refresh();
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "No se pudo iniciar la demo. Inténtalo de nuevo."
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-3">
      <Button
        className="w-full sm:w-auto"
        size="lg"
        onClick={startDemo}
        disabled={pending}
      >
        {pending ? "Preparando tu espacio…" : "Probar Inventra gratis"}
      </Button>
      <p role="status" aria-live="polite" className="text-sm text-destructive">
        {error}
      </p>
    </div>
  );
}
