"use client";

import { useLayoutEffect, useRef } from "react";

export function useDownloadRequest() {
  const request = useRef<AbortController | null>(null);

  useLayoutEffect(() => () => {
    request.current?.abort();
  }, []);

  return request;
}
