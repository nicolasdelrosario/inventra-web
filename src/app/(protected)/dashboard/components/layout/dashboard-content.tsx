"use client";

import { useParams } from "next/navigation";
import { type ReactNode, Suspense } from "react";

export function DashboardContent({ children }: { children: ReactNode }) {
  const { id } = useParams<{ id?: string }>();

  // Detail pages must finish their not-found checks before streaming.
  return id === undefined ? <Suspense>{children}</Suspense> : children;
}
