"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { Download, Paperclip } from "lucide-react";
import { type MouseEvent, useId, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { useDownloadRequest } from "@/hooks/use-download-request";
import { downloadBlob } from "@/lib/download";
import {
  confirmWorkspaceSession,
  readWorkspaceSessionKey,
  SESSION_CHANGE_EVENT,
  WORKSPACE_CHANGED,
  WORKSPACE_CHANGED_MESSAGE,
  WORKSPACE_HEADER,
  workspaceFetch,
} from "@/lib/workspace-session";
import { attachmentIdHeader, attachmentListSchema, type AttachmentMetadata } from "@/models/attachments/schemas";
import { useRBACContext } from "@/models/auth/components/rbac-context";

export type AttachmentEntityType = "product" | "supplier" | "movement" | "purchaseOrder";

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
  const headingRef = useRef<HTMLHeadingElement>(null);
  const request = useDownloadRequest();
  const [isRetrying, setIsRetrying] = useState(false);
  const { data: attachments = [], isError, isFetching, isPending, refetch } = useQuery({
    queryKey: ["attachments", companyId, userId, entityType, entityId],
    queryFn: async ({ signal }): Promise<AttachmentMetadata[]> => {
      const query = new URLSearchParams({ entityType, entityId });
      const response = await workspaceFetch(`/api/v1/attachments?${query}`, { signal });
      if (!response.ok) throw new Error("No se pudieron cargar los adjuntos.");
      return attachmentListSchema.parse(await response.json());
    },
    staleTime: 0,
    gcTime: 0,
    retry: false,
  });
  const download = useMutation({
    mutationFn: async ({ id, fileName, signal }: AttachmentMetadata & { signal: AbortSignal }) => {
      const workspace = readWorkspaceSessionKey();
      try {
        const response = await workspaceFetch(`/api/v1/attachments/${encodeURIComponent(id)}/download`, { signal });
        if (response.headers.get(WORKSPACE_HEADER) === WORKSPACE_CHANGED) {
          throw new Error(WORKSPACE_CHANGED_MESSAGE);
        }
        if (response.status !== 200 || response.headers.get(attachmentIdHeader) !== id) {
          throw new Error("No se pudo descargar el adjunto.");
        }
        const blob = await response.blob();
        const sessionMatches = await confirmWorkspaceSession(workspace, signal);
        if (signal.aborted) return;
        if (!sessionMatches) {
          window.dispatchEvent(new Event(SESSION_CHANGE_EVENT));
          throw new Error(WORKSPACE_CHANGED_MESSAGE);
        }
        downloadBlob(blob, fileName);
      } catch (error) {
        if (!signal.aborted) throw error;
      } finally {
        request.current = null;
      }
    },
  });

  async function retryList(event: MouseEvent<HTMLButtonElement>) {
    if (isRetrying || isFetching) return;
    const trigger = event.currentTarget;
    setIsRetrying(true);
    try {
      const result = await refetch({ cancelRefetch: false });
      if (result.isSuccess && document.activeElement === trigger) headingRef.current?.focus();
    } finally {
      setIsRetrying(false);
    }
  }

  return (
    <section aria-labelledby={`${headingId}-heading`} className="space-y-3">
      <h2
        ref={headingRef}
        id={`${headingId}-heading`}
        tabIndex={-1}
        className="flex items-center gap-2 rounded-sm text-base font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <Paperclip aria-hidden="true" className="size-4" /> Adjuntos
      </h2>
      <p role="status" className="sr-only">
        {isRetrying ? "Reintentando la consulta de adjuntos…" :
          download.isPending ? `Descargando ${download.variables.fileName}…` : ""}
      </p>
      {isError || isRetrying ? (
        <div className="flex flex-wrap items-center gap-2">
          <FieldError>No se pudieron cargar los adjuntos.</FieldError>
          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-disabled={isRetrying || isFetching || undefined}
            className="aria-disabled:opacity-50"
            onClick={retryList}
          >
            {isRetrying ? "Reintentando…" : "Reintentar"}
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
            const failed = download.isError && download.variables?.id === attachment.id;
            const errorId = failed ? `${headingId}-${attachment.id}-error` : undefined;
            return (
              <li key={attachment.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 p-3">
                <div className="grid min-w-0 gap-0.5">
                  <span className="wrap-anywhere text-sm">{attachment.fileName}</span>
                  <span className="text-xs text-muted-foreground">{formatBytes(attachment.sizeBytes)}</span>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  aria-disabled={download.isPending || undefined}
                  aria-describedby={errorId}
                  className="aria-disabled:opacity-50"
                  aria-label={`${downloading ? "Descargando" : "Descargar"} ${attachment.fileName}`}
                  onClick={() => {
                    if (download.isPending || request.current) return;
                    const controller = new AbortController();
                    request.current = controller;
                    download.mutate({ ...attachment, signal: controller.signal });
                  }}
                >
                  {downloading ? <Spinner aria-hidden="true" /> : <Download aria-hidden="true" />}
                  {downloading ? "Descargando…" : "Descargar"}
                </Button>
                {failed && (
                  <FieldError id={errorId} className="col-span-2">
                    {download.error?.message === WORKSPACE_CHANGED_MESSAGE ? WORKSPACE_CHANGED_MESSAGE :
                      "No se pudo descargar el adjunto. Vuelve a intentarlo."}
                  </FieldError>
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
