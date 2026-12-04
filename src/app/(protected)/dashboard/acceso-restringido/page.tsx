import Link from "next/link";

import { Shell } from "@/components/shell";
import { Button } from "@/components/ui/button";
import { Routes } from "@/core/routes";

export default function AccessDeniedPage() {
  return (
    <Shell className="max-w-6xl px-4 pt-8 sm:px-6 sm:pt-10">
      <div className="max-w-lg space-y-5">
        <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
          Acceso restringido
        </h1>
        <p className="text-muted-foreground">
          Tu rol en esta empresa no tiene acceso a la sección solicitada.
        </p>
        <Button asChild variant="outline" className="min-h-10">
          <Link href={Routes.dashboard.path}>Volver al resumen</Link>
        </Button>
      </div>
    </Shell>
  );
}
