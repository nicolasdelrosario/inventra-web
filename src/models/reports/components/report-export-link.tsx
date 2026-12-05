"use client";

import { type MouseEvent, useId, useLayoutEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { DEFAULT_LOCALE } from "@/core/constants";
import { downloadBlob } from "@/lib/download";
import { EXPORT_ROW_LIMIT } from "@/lib/export";
import { cn } from "@/lib/utils";
import {
  confirmWorkspaceSession,
  readWorkspaceSessionKey,
  SESSION_CHANGE_EVENT,
  WORKSPACE_CHANGED_MESSAGE,
} from "@/lib/workspace-session";

const rowLimit = new Intl.NumberFormat(DEFAULT_LOCALE).format(EXPORT_ROW_LIMIT);
const messages = {
  pending: "Preparando el CSV…",
  complete: "El CSV está listo.",
  truncated: `El CSV incluye las primeras ${rowLimit} filas. Hay más resultados.`,
  failed: "No se pudo exportar el CSV. Vuelve a intentarlo.",
  invalidFilters: "No se pudo exportar con estos filtros. Corrígelos y pulsa «Ver reporte».",
  workspaceChanged: WORKSPACE_CHANGED_MESSAGE,
};

export function ReportExportLink({ href }: { href: string }) {
  const hintId = useId();
  const [status, setStatus] = useState<keyof typeof messages>();
  const request = useRef<AbortController | null>(null);
  const pending = status === "pending";
  const failed = status === "failed" || status === "invalidFilters" || status === "workspaceChanged";
  const showScope = status !== "truncated";

  useLayoutEffect(() => () => {
    request.current?.abort();
  }, []);

  async function exportReport(event: MouseEvent<HTMLAnchorElement>) {
    if (request.current) {
      event.preventDefault();
      return;
    }
    if (event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;

    event.preventDefault();
    const controller = new AbortController();
    const { signal } = controller;
    request.current = controller;
    setStatus("pending");
    const workspace = readWorkspaceSessionKey();
    try {
      const response = await fetch(href, { cache: "no-store", redirect: "error", signal });
      const isCSV = response.ok && response.headers.get("Content-Type")?.startsWith("text/csv");
      const blob = isCSV ? await response.blob() : null;
      const workspaceChanged = response.status === 409 || (blob && !(await confirmWorkspaceSession(workspace, signal)));
      if (signal.aborted) return;
      if (workspaceChanged) {
        window.dispatchEvent(new Event(SESSION_CHANGE_EVENT));
        setStatus("workspaceChanged");
        return;
      }
      if (!blob) {
        setStatus(response.status === 400 ? "invalidFilters" : "failed");
        return;
      }

      const filename = response.headers.get("Content-Disposition")
        ?.match(/filename="([a-z0-9-]+\.csv)"/i)?.[1];
      downloadBlob(blob, filename ?? "reporte.csv");
      setStatus(response.headers.get("X-Export-Truncated") === "true" ? "truncated" : "complete");
    } catch {
      if (!signal.aborted) setStatus("failed");
    } finally {
      request.current = null;
    }
  }

  return (
    <div className="grid min-w-0 justify-items-start gap-1 sm:justify-items-end sm:text-right">
      <Button asChild size="sm" variant="outline" className="aria-disabled:opacity-50">
        <a href={href} download aria-describedby={showScope ? hintId : undefined} aria-disabled={pending || undefined} onClick={exportReport}>
          Exportar CSV
        </a>
      </Button>
      {showScope && (
        <p id={hintId} className="text-xs text-muted-foreground">
          Desde la primera fila, hasta {rowLimit} resultados filtrados.
        </p>
      )}
      <p role="status" className={cn("max-w-72 text-sm empty:sr-only", failed && "text-destructive")}>
        {status && messages[status]}
      </p>
    </div>
  );
}
