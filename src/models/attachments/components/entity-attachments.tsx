"use client";

import { Download, Paperclip, Trash2 } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";

import { Button } from "@/components/ui/button";

const maxFileSize = 10 * 1024 * 1024;
const acceptedTypes = ["application/pdf", "image/png", "image/jpeg"];

export type AttachmentEntityType = "product" | "supplier" | "movement" | "purchaseOrder";
type AttachmentMetadata = {
  id: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
};
type Feedback = { entityKey: string; message: string; error: boolean };

type EntityAttachmentsProps = {
  entityType: AttachmentEntityType;
  entityId: string;
  readOnly?: boolean;
  canUpload?: boolean;
  canDelete?: boolean;
};

export function EntityAttachments({
  entityType,
  entityId,
  readOnly = false,
  canUpload = false,
  canDelete = false,
}: EntityAttachmentsProps) {
  const inputId = useId();
  const entityKey = `${entityType}:${entityId}`;
  const entityKeyRef = useRef(entityKey);
  entityKeyRef.current = entityKey;
  const requestRef = useRef(0);
  const operationControllers = useRef(new Set<AbortController>());
  const [list, setList] = useState<{ entityKey: string; items: AttachmentMetadata[] }>();
  const [loadingKey, setLoadingKey] = useState(entityKey);
  const [busyState, setBusyState] = useState<{ entityKey: string; busy: boolean }>();
  const busy = busyState?.entityKey === entityKey && busyState.busy;
  const [feedback, setFeedback] = useState<Feedback>();
  const attachments = list?.entityKey === entityKey ? list.items : [];
  const loading = loadingKey === entityKey;
  const message = feedback?.entityKey === entityKey ? feedback : undefined;
  const mayUpload = !readOnly && canUpload;
  const mayDelete = !readOnly && canDelete;

  useEffect(() => {
    const controller = new AbortController();
    const activeOperations = operationControllers.current;
    const request = ++requestRef.current;
    setLoadingKey(entityKey);
    setFeedback(undefined);
    const query = new URLSearchParams({ entityType, entityId });
    void fetch(`/api/v1/attachments?${query}`, { signal: controller.signal }).then(async (response) => {
      if (!response.ok) throw new Error();
      const items = await response.json() as AttachmentMetadata[];
      if (!controller.signal.aborted && request === requestRef.current && entityKeyRef.current === entityKey) {
        setList({ entityKey, items });
      }
    }).catch(() => {
      if (!controller.signal.aborted && request === requestRef.current && entityKeyRef.current === entityKey) {
        setFeedback({ entityKey, message: "No se pudieron cargar los adjuntos.", error: true });
      }
    }).finally(() => {
      if (!controller.signal.aborted && request === requestRef.current && entityKeyRef.current === entityKey) setLoadingKey("");
    });
    return () => {
      controller.abort();
      activeOperations.forEach((operation) => operation.abort());
      activeOperations.clear();
    };
  }, [entityId, entityKey, entityType]);

  function startOperation() {
    const controller = new AbortController();
    operationControllers.current.add(controller);
    setBusyState({ entityKey, busy: true });
    setFeedback(undefined);
    return controller;
  }

  function finishOperation(controller: AbortController) {
    operationControllers.current.delete(controller);
    if (entityKeyRef.current === entityKey) setBusyState({ entityKey, busy: operationControllers.current.size > 0 });
  }

  async function upload(file?: File) {
    if (!file) return;
    if (!acceptedTypes.includes(file.type)) {
      setFeedback({ entityKey, message: "Solo se permiten archivos PDF, PNG o JPEG.", error: true });
      return;
    }
    if (!file.size || file.size > maxFileSize) {
      setFeedback({ entityKey, message: "El archivo debe pesar como máximo 10 MiB y no estar vacío.", error: true });
      return;
    }
    const controller = startOperation();
    try {
      const form = new FormData();
      form.set("file", file);
      form.set("entityType", entityType);
      form.set("entityId", entityId);
      const response = await fetch("/api/v1/attachments", { method: "POST", body: form, signal: controller.signal });
      if (!response.ok) throw new Error();
      if (entityKeyRef.current !== entityKey) return;
      setFeedback({ entityKey, message: "Adjunto cargado.", error: false });
      const request = ++requestRef.current;
      const query = new URLSearchParams({ entityType, entityId });
      try {
        const listing = await fetch(`/api/v1/attachments?${query}`, { signal: controller.signal });
        if (!listing.ok) throw new Error();
        const items = await listing.json() as AttachmentMetadata[];
        if (request === requestRef.current && entityKeyRef.current === entityKey && !controller.signal.aborted) {
          setList({ entityKey, items });
          setLoadingKey("");
        }
      } catch {
        if (!controller.signal.aborted && entityKeyRef.current === entityKey) {
          setFeedback({ entityKey, message: "Adjunto cargado, pero no se pudo actualizar la lista.", error: true });
          setLoadingKey("");
        }
      }
    } catch {
      if (!controller.signal.aborted && entityKeyRef.current === entityKey) setFeedback({ entityKey, message: "No se pudo cargar el adjunto.", error: true });
    } finally {
      finishOperation(controller);
    }
  }

  function download(attachment: AttachmentMetadata) {
    const link = document.createElement("a");
    link.href = `/api/v1/attachments/${encodeURIComponent(attachment.id)}/download`;
    link.download = attachment.fileName;
    link.textContent = `Descargar ${attachment.fileName}`;
    link.className = "sr-only";
    document.body.append(link);
    link.click();
    link.remove();
  }

  async function remove(attachment: AttachmentMetadata) {
    if (!window.confirm(`¿Eliminar ${attachment.fileName}?`)) return;
    const controller = startOperation();
    try {
      const response = await fetch(`/api/v1/attachments/${encodeURIComponent(attachment.id)}`, { method: "DELETE", signal: controller.signal });
      if (!response.ok) throw new Error();
      if (entityKeyRef.current !== entityKey) return;
      setList((current) => current?.entityKey === entityKey ? { entityKey, items: current.items.filter(({ id }) => id !== attachment.id) } : current);
      setFeedback({ entityKey, message: "Adjunto eliminado.", error: false });
    } catch {
      if (!controller.signal.aborted && entityKeyRef.current === entityKey) setFeedback({ entityKey, message: "No se pudo eliminar el adjunto.", error: true });
    } finally {
      finishOperation(controller);
    }
  }

  return (
    <section aria-labelledby={`${inputId}-heading`} className="space-y-3">
      <h2 id={`${inputId}-heading`} className="flex items-center gap-2 text-base font-semibold">
        <Paperclip aria-hidden="true" className="size-4" /> Adjuntos
      </h2>
      {mayUpload && (
        <div className="space-y-1">
          <label htmlFor={inputId} className="sr-only">Seleccionar adjunto (PDF, PNG o JPEG; máximo 10 MiB)</label>
          <input
            id={inputId}
            type="file"
            accept="application/pdf,image/png,image/jpeg"
            disabled={busy}
            onChange={(event) => {
              const file = event.currentTarget.files?.[0];
              event.currentTarget.value = "";
              void upload(file);
            }}
            className="block max-w-full text-sm file:mr-3 file:rounded-md file:border-0 file:bg-primary file:px-3 file:py-1.5 file:text-primary-foreground"
          />
          <p className="text-sm text-muted-foreground">PDF, PNG o JPEG; máximo 10 MiB.</p>
        </div>
      )}
      {message && <p role={message.error ? "alert" : "status"} aria-live={message.error ? "assertive" : "polite"} className="text-sm">{message.message}</p>}
      {loading ? <p role="status">Cargando adjuntos…</p> : attachments.length === 0 ? (
        <p className="text-sm text-muted-foreground">No hay adjuntos.</p>
      ) : (
        <ul className="divide-y rounded-md border">
          {attachments.map((attachment) => (
            <li key={attachment.id} className="flex flex-wrap items-center justify-between gap-2 p-3">
              <span className="min-w-0 break-all text-sm">{attachment.fileName}</span>
              <span className="text-sm text-muted-foreground">{formatBytes(attachment.sizeBytes)}</span>
              <div className="flex gap-2">
                <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => void download(attachment)} aria-label={`Descargar ${attachment.fileName}`}>
                  <Download aria-hidden="true" /> Descargar
                </Button>
                {mayDelete && (
                  <Button type="button" variant="destructive" size="sm" disabled={busy} onClick={() => void remove(attachment)} aria-label={`Eliminar ${attachment.fileName}`}>
                    <Trash2 aria-hidden="true" /> Eliminar
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function formatBytes(bytes: number) {
  return bytes < 1024 * 1024 ? `${Math.ceil(bytes / 1024)} KB` : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
