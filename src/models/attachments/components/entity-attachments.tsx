"use client";

import { Download, Paperclip } from "lucide-react";
import { useEffect, useId, useState } from "react";

import { Button } from "@/components/ui/button";

export type AttachmentEntityType = "product" | "supplier" | "movement" | "purchaseOrder";
type AttachmentMetadata = {
  id: string;
  fileName: string;
  sizeBytes: number;
};

type EntityAttachmentsProps = {
  entityType: AttachmentEntityType;
  entityId: string;
};

export function EntityAttachments({ entityType, entityId }: EntityAttachmentsProps) {
  const headingId = useId();
  const [result, setResult] = useState<{ key: string; items?: AttachmentMetadata[]; failed?: boolean }>();
  const entityKey = `${entityType}:${entityId}`;

  useEffect(() => {
    const controller = new AbortController();
    const query = new URLSearchParams({ entityType, entityId });
    void fetch(`/api/v1/attachments?${query}`, { signal: controller.signal }).then(async (response) => {
      if (!response.ok) throw new Error();
      const items = await response.json() as AttachmentMetadata[];
      if (!controller.signal.aborted) setResult({ key: entityKey, items });
    }).catch(() => {
      if (!controller.signal.aborted) setResult({ key: entityKey, failed: true });
    });
    return () => controller.abort();
  }, [entityId, entityKey, entityType]);

  const loading = result?.key !== entityKey;
  const failed = result?.key === entityKey && result.failed;
  const attachments = result?.key === entityKey ? result.items ?? [] : [];

  return (
    <section aria-labelledby={`${headingId}-heading`} className="space-y-3">
      <h2 id={`${headingId}-heading`} className="flex items-center gap-2 text-base font-semibold">
        <Paperclip aria-hidden="true" className="size-4" /> Adjuntos
      </h2>
      {failed ? <p role="alert" className="text-sm">No se pudieron cargar los adjuntos.</p> : loading ? (
        <p role="status">Cargando adjuntos…</p>
      ) : attachments.length === 0 ? (
        <p className="text-sm text-muted-foreground">No hay adjuntos.</p>
      ) : (
        <ul className="divide-y rounded-md border">
          {attachments.map((attachment) => (
            <li key={attachment.id} className="flex flex-wrap items-center justify-between gap-2 p-3">
              <span className="min-w-0 break-all text-sm">{attachment.fileName}</span>
              <span className="text-sm text-muted-foreground">{formatBytes(attachment.sizeBytes)}</span>
              <Button asChild variant="outline" size="sm">
                <a href={`/api/v1/attachments/${encodeURIComponent(attachment.id)}/download`} download={attachment.fileName}>
                  <Download aria-hidden="true" /> Descargar
                </a>
              </Button>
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
