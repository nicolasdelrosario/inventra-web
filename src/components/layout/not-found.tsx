import { ArrowLeft } from "lucide-react";
import Link from "next/link";

import { TypographyH1, TypographyLead } from "@/components/typography";
import { Button } from "@/components/ui/button";
import { Routes } from "@/core/routes";

export default function NotFound() {
  return (
    <main className="flex min-h-svh w-full flex-col items-center justify-center bg-background px-6 py-16 text-center text-foreground">
      <div className="max-w-2xl">
        <p className="text-8xl leading-none font-semibold tracking-[-0.04em] sm:text-9xl">
          404
        </p>
        <TypographyH1 className="mt-8 text-2xl sm:text-4xl">
          Página no encontrada
        </TypographyH1>
        <TypographyLead className="mx-auto mt-4 max-w-md text-muted-foreground">
          La página que buscas no existe o fue movida. Verifica la URL o
          regresa al inicio.
        </TypographyLead>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Button asChild size="lg" className="gap-2">
            <Link href={Routes.home.path}>
              <ArrowLeft className="h-4 w-4" />
              Volver al inicio
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link href={Routes.demo.path}>Ver demo</Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
