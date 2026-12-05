"use client";

import { useCallback, useMemo, useState, useSyncExternalStore } from "react";
import type { ZodType } from "zod";

const pendingStockRequestEvent = "inventra:pending-stock-request-changed";

function subscribe(onChange: () => void) {
  window.addEventListener(pendingStockRequestEvent, onChange);
  return () => window.removeEventListener(pendingStockRequestEvent, onChange);
}

export function usePendingStockRequest<T>(storageKey: string, schema: ZodType<T>) {
  const [unstored, setUnstored] = useState<T | null>();
  const read = useCallback(() => {
    try {
      return window.sessionStorage.getItem(storageKey);
    } catch {
      return null;
    }
  }, [storageKey]);
  const stored = useSyncExternalStore(subscribe, read, () => null);
  const pending = useMemo(() => {
    if (unstored !== undefined) return unstored;
    if (!stored) return null;
    try {
      return schema.safeParse(JSON.parse(stored)).data ?? null;
    } catch {
      return null;
    }
  }, [schema, stored, unstored]);

  function store(request: T | null) {
    try {
      if (request) window.sessionStorage.setItem(storageKey, JSON.stringify(request));
      else window.sessionStorage.removeItem(storageKey);
      setUnstored(undefined);
      window.dispatchEvent(new Event(pendingStockRequestEvent));
    } catch {
      // shortcut: blocked session storage limits recovery to this sheet instance, upgrade if offline storage is needed.
      setUnstored(request);
    }
  }

  return [pending, store] as const;
}
