"use client";

import { createContext, type ReactNode, useContext, useState } from "react";
import { toast } from "sonner";

import { useDataTableQuery } from "@/components/data-table/data-table-query-provider";
import { useDownloadRequest } from "@/hooks/use-download-request";
import { downloadCSV, type prepareTableCSV } from "@/lib/export";
import {
  confirmWorkspaceSession,
  readWorkspaceSessionKey,
  SESSION_CHANGE_EVENT,
  WORKSPACE_CHANGED_MESSAGE,
} from "@/lib/workspace-session";

type ExportSource = "menu" | "selection";
type PreparedCSV = ReturnType<typeof prepareTableCSV> & { onDownloaded?: () => void };
type PrepareCSV = (workspace: string) => PreparedCSV | undefined | Promise<PreparedCSV | undefined>;

const TableExportContext = createContext<{
  exporting?: ExportSource;
  updating: boolean;
  exportCSV: (source: ExportSource, prepare: PrepareCSV, errorMessage?: string) => Promise<void>;
} | null>(null);

export function DataTableExportProvider({ children }: { children: ReactNode }) {
  const { updating } = useDataTableQuery();
  const [exporting, setExporting] = useState<ExportSource>();
  const request = useDownloadRequest();

  async function exportCSV(
    source: ExportSource,
    prepare: PrepareCSV,
    errorMessage = "No se pudo exportar el CSV. Vuelve a intentarlo."
  ) {
    if (updating || request.current) return;
    const controller = new AbortController();
    const { signal } = controller;
    request.current = controller;
    setExporting(source);

    const workspace = readWorkspaceSessionKey();
    try {
      const csv = workspace ? await prepare(workspace) : undefined;
      if (signal.aborted) return;
      const sessionMatches = csv && await confirmWorkspaceSession(workspace, signal);
      if (signal.aborted) return;
      if (!sessionMatches) {
        window.dispatchEvent(new Event(SESSION_CHANGE_EVENT));
        toast.warning(WORKSPACE_CHANGED_MESSAGE);
        return;
      }
      downloadCSV(csv.filename, csv.headers, csv.rows);
      csv.onDownloaded?.();
    } catch {
      if (!signal.aborted) toast.error(errorMessage);
    } finally {
      request.current = null;
      setExporting(undefined);
    }
  }

  return <TableExportContext.Provider value={{ exporting, updating, exportCSV }}>{children}</TableExportContext.Provider>;
}

export function useDataTableExport() {
  const context = useContext(TableExportContext);
  if (!context) throw new Error("DataTable export controls require a DataTableExportProvider.");
  return context;
}
