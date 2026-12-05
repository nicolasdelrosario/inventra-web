"use client";

import {
  createContext,
  type ReactNode,
  type TransitionStartFunction,
  useCallback,
  useContext,
  useMemo,
  useTransition,
} from "react";
import { toast } from "sonner";

interface DataTableQuery {
  updating: boolean;
  startTransition?: TransitionStartFunction;
  trackUpdate: (update: Promise<URLSearchParams>) => void;
}

const DataTableQueryContext = createContext<DataTableQuery>({
  updating: false,
  trackUpdate: (update) => { void update; },
});

export function DataTableQueryProvider({ children }: { children: ReactNode }) {
  const [updating, startTransition] = useTransition();
  const trackUpdate = useCallback((update: Promise<URLSearchParams>) => {
    // The adapter starts the navigation only after flushing the queued URL update.
    startTransition(async () => {
      try {
        await update;
      } catch {
        toast.error("No se pudo actualizar la tabla. Vuelve a intentarlo.");
      }
    });
  }, [startTransition]);

  const query = useMemo(() => ({ updating, startTransition, trackUpdate }), [
    updating, startTransition, trackUpdate,
  ]);

  return <DataTableQueryContext.Provider value={query}>{children}</DataTableQueryContext.Provider>;
}

export function useDataTableQuery() {
  return useContext(DataTableQueryContext);
}
