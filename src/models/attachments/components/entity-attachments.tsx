"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { Download, Paperclip } from "lucide-react";
import { useId } from "react";

import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { downloadBlob } from "@/lib/download";
import { workspaceFetch } from "@/lib/workspace-session";
import { useRBACContext } from "@/models/auth/components/rbac-context";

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

export function EntityAttachments(props: EntityAttachmentsProps) {
  const { session } = useRBACContext();
  if (!session?.companyId || session.isDemo) return null;

  return (
    <AttachmentList
      key={`${session.companyId}:${session.userId}:${props.entityType}:${props.entityId}`}
      companyId={session.companyId}
      userId={session.userId}
      {...props}
    />
  );
}

function AttachmentList({ entityType, entityId, companyId, userId }: EntityAttachmentsProps & {
  companyId: string;
  userId: string;
}) {
  const headingId = useId();
  const { data: attachments = [], isError, isPending, refetch } = useQuery({
    queryKey: ["attachments", companyId, userId, entityType, entityId],
    queryFn: async ({ signal }): Promise<AttachmentMetadata[]> => {
      const query = new URLSearchParams({ entityType, entityId });
      const response = await workspaceFetch(`/api/v1/attachments?${query}`, { signal });
      if (!response.ok) throw new Error("No se pudieron cargar los adjuntos.");
      return response.json();
    },
    staleTime: 0,
    gcTime: 0,
    retry: false,
  });
  const download = useMutation({
    mutationFn: async ({ id, fileName }: AttachmentMetadata) => {
      const response = await workspaceFetch(`/api/v1/attachments/${encodeURIComponent(id)}/download`);
      if (!response.ok) throw new Error("No se pudo descargar el adjunto.");
      downloadBlob(await response.blob(), fileName);
    },
  });

  return (
    <section aria-labelledby={`${headingId}-heading`} className="space-y-3">
      <h2 id={`${headingId}-heading`} className="flex items-center gap-2 text-base font-semibold">
        <Paperclip aria-hidden="true" className="size-4" /> Adjuntos
      </h2>
      {isError ? (
        <div className="flex flex-wrap items-center gap-2">
          <FieldError>No se pudieron cargar los adjuntos.</FieldError>
          <Button type="button" variant="outline" size="sm" onClick={() => void refetch()}>
            Reintentar
          </Button>
        </div>
      ) : isPending ? (
        <p role="status" className="text-sm text-muted-foreground">Cargando adjuntos…</p>
      ) : attachments.length === 0 ? (
        <p className="text-sm text-muted-foreground">No hay adjuntos.</p>
      ) : (
        <ul className="divide-y rounded-md border">
          {attachments.map((attachment) => {
            const downloading = download.isPending && download.variables.id === attachment.id;
            return (
              <li key={attachment.id} className="flex flex-wrap items-center justify-between gap-2 p-3">
                <span className="min-w-0 wrap-anywhere text-sm">{attachment.fileName}</span>
                <span className="text-sm text-muted-foreground">{formatBytes(attachment.sizeBytes)}</span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={download.isPending}
                  aria-label={`${downloading ? "Descargando" : "Descargar"} ${attachment.fileName}`}
                  onClick={() => download.mutate(attachment)}
                >
                  {downloading ? <Spinner aria-hidden="true" /> : <Download aria-hidden="true" />}
                  {downloading ? "Descargando…" : "Descargar"}
                </Button>
                {download.isError && download.variables?.id === attachment.id && (
                  <FieldError className="w-full">No se pudo descargar el adjunto. Vuelve a intentarlo.</FieldError>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function formatBytes(bytes: number) {
  return bytes < 1024 * 1024 ? `${Math.ceil(bytes / 1024)} KB` : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
