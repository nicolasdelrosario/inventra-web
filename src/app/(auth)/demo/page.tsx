import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";

import { AuthLayout } from "@/app/(auth)/auth-layout";
import { StartDemoButton } from "@/app/(auth)/demo/start-demo-button";
import { Button } from "@/components/ui/button";
import { WA_MSG_COMENZAR } from "@/core/constants";
import { Routes } from "@/core/routes";
import { getSession } from "@/lib/dal";
import { getWhatsAppUrl } from "@/lib/whatsapp";
import { trustedClientIp } from "@/models/auth/trusted-client-ip";

export const metadata: Metadata = {
  title: "Prueba la demo",
  description:
    "Explora Inventra con productos, almacenes, movimientos y compras ficticios. No necesitas registrarte.",
};

export default async function Page() {
  const [session, requestHeaders] = await Promise.all([
    getSession(),
    headers(),
  ]);
  if (session)
    redirect(session.companyId ? Routes.dashboard.path : Routes.selectWorkspace.path);
  const available = Boolean(trustedClientIp({ headers: requestHeaders }));

  return (
    <AuthLayout>
      <div className="mb-8 space-y-3">
        <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
          Prueba Inventra
        </h1>
        <p className="max-w-md leading-7 text-muted-foreground">
          Explora productos, almacenes, movimientos y compras con datos
          ficticios. No necesitas registrarte.
        </p>
      </div>
      <div className="space-y-5">
        {available ? (
          <>
            <StartDemoButton />
            <p className="max-w-md text-sm leading-6 text-muted-foreground">
              Tu espacio de práctica se elimina automáticamente después de 2
              horas.
            </p>
          </>
        ) : (
          <p className="text-sm leading-6 text-muted-foreground">
            La demo no está disponible en este momento.
          </p>
        )}
        <div className="flex flex-col items-start gap-3 sm:flex-row">
          <Button
            asChild
            className="min-h-10"
            variant={available ? "outline" : "default"}
          >
            <Link href={Routes.login.path}>Iniciar sesión</Link>
          </Button>
          <Button asChild className="min-h-10" variant="ghost">
            <Link
              href={getWhatsAppUrl(WA_MSG_COMENZAR)}
              target="_blank"
              rel="noopener noreferrer"
            >
              Contactar por WhatsApp
            </Link>
          </Button>
        </div>
      </div>
    </AuthLayout>
  );
}
