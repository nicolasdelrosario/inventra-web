import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { InventoryDemo } from "@/components/layout/inventory-demo";
import { Button } from "@/components/ui/button";
import { WA_MSG_COMENZAR } from "@/core/constants";
import { Routes } from "@/core/routes";
import { env } from "@/env.mjs";
import { getWhatsAppUrl } from "@/lib/whatsapp";

const actionClassName =
  "h-12 min-w-0 rounded-md px-3 text-base whitespace-normal sm:px-6";

export function Hero() {
  return (
    <section className="mx-auto grid w-full max-w-7xl items-center gap-12 px-6 pt-14 pb-20 md:px-10 md:pb-28 lg:grid-cols-[1fr_1fr] lg:gap-12 lg:pt-10">
      <div className="max-w-xl min-w-0">
        <h1 className="text-5xl leading-[1.02] font-semibold tracking-[-0.045em] text-balance text-foreground sm:text-6xl lg:text-7xl xl:text-[5.25rem]">
          Tu inventario, <span className="text-action-text">en orden.</span>
        </h1>
        <p className="mt-7 max-w-md text-lg leading-8 text-muted-foreground">
          Productos, existencias y movimientos por almacén, en un solo espacio
          de trabajo.
        </p>
        <div className="mt-9 flex flex-col gap-3 sm:flex-row">
          {env.TRUSTED_PROXY_IP_HEADER && (
            <Button asChild size="lg" className={actionClassName}>
              <Link href={Routes.demo.path}>
                Probar demo
                <ArrowRight aria-hidden="true" className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          )}
          <Button
            asChild
            size="lg"
            variant={env.TRUSTED_PROXY_IP_HEADER ? "outline" : "default"}
            className={actionClassName}
          >
            <Link href={Routes.login.path}>Iniciar sesión</Link>
          </Button>
        </div>
        <p className="mt-6 text-sm text-muted-foreground">
          ¿Quieres saber más?{" "}
          <a
            className="font-medium text-action-text underline underline-offset-4"
            href={getWhatsAppUrl(WA_MSG_COMENZAR)}
            target="_blank"
            rel="noopener noreferrer"
          >
            Contacta por WhatsApp
          </a>
        </p>
      </div>
      <InventoryDemo />
    </section>
  );
}
