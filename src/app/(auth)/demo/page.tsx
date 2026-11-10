import Link from "next/link";

import { AuthLayout } from "@/app/(auth)/auth-layout";
import { Button } from "@/components/ui/button";
import { WA_MSG_COMENZAR } from "@/core/constants";
import { Routes } from "@/core/routes";
import { getWhatsAppUrl } from "@/lib/whatsapp";

export default function Page() {
  return (
    <AuthLayout>
      <div className="mb-8 space-y-3">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Demo no disponible
        </h1>
        <p className="max-w-md leading-7 text-muted-foreground">
          El acceso de demostración no está disponible. Puedes iniciar sesión o
          contactarnos por WhatsApp.
        </p>
      </div>
      <div className="flex flex-col items-start gap-3 sm:flex-row">
        <Button asChild>
          <Link href={Routes.login.path}>Iniciar sesión</Link>
        </Button>
        <Button asChild variant="outline">
          <Link
            href={getWhatsAppUrl(WA_MSG_COMENZAR)}
            target="_blank"
            rel="noopener noreferrer"
          >
            Contactar por WhatsApp
          </Link>
        </Button>
      </div>
    </AuthLayout>
  );
}
