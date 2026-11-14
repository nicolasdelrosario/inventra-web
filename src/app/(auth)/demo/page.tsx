import Link from "next/link";
import { redirect } from "next/navigation";

import { AuthLayout } from "@/app/(auth)/auth-layout";
import { StartDemoButton } from "@/app/(auth)/demo/start-demo-button";
import { Button } from "@/components/ui/button";
import { WA_MSG_COMENZAR } from "@/core/constants";
import { Routes } from "@/core/routes";
import { getSession } from "@/lib/dal";
import { getWhatsAppUrl } from "@/lib/whatsapp";

export default async function Page() {
  const session = await getSession();
  if (session?.isDemo) redirect(Routes.dashboard.path);

  return (
    <AuthLayout>
      <div className="mb-8 space-y-3">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Prueba Inventra con un espacio propio
        </h1>
        <p className="max-w-md leading-7 text-muted-foreground">
          Explora productos, almacenes, movimientos, compras y reportes con
          información completamente ficticia. No necesitas registrarte.
        </p>
      </div>
      <div className="space-y-5">
        <StartDemoButton />
        <p className="max-w-md text-sm leading-6 text-muted-foreground">
          El espacio dura 2 horas y luego se elimina automáticamente. Cada
          visitante recibe sus propios datos aislados; las operaciones no
          afectan información real.
        </p>
        <div className="flex flex-col items-start gap-3 sm:flex-row">
          <Button asChild variant="outline">
            <Link href={Routes.login.path}>Ya tengo una cuenta</Link>
          </Button>
          <Button asChild variant="ghost">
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
