"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { Shell } from "@/components/shell";
import { Button } from "@/components/ui/button";

export function PageError({ reset }: { reset: () => void }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function retry() {
    startTransition(() => {
      router.refresh();
      reset();
    });
  }

  return (
    <Shell className="min-w-0 gap-5 px-4 pt-8 sm:px-6 sm:pt-10">
      <div role="alert" className="border-b pb-5">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          No pudimos cargar esta página
        </h1>
      </div>
      <Button type="button" className="min-h-10 w-fit" disabled={isPending} onClick={retry}>
        {isPending ? "Reintentando…" : "Reintentar"}
      </Button>
    </Shell>
  );
}
