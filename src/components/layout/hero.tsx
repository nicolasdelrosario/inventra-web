import { ArrowRight, Boxes, Package, Warehouse } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { WA_MSG_COMENZAR } from "@/core/constants";
import { Routes } from "@/core/routes";
import { env } from "@/env.mjs";
import { getWhatsAppUrl } from "@/lib/whatsapp";

const sampleItems = [
  {
    name: "Café de altura",
    detail: "CAF-250 · Bolsa 250 g",
    quantity: "128",
    icon: Package,
  },
  {
    name: "Taza cerámica",
    detail: "TAZ-01 · Azul",
    quantity: "36",
    icon: Package,
  },
  {
    name: "Miel de abeja",
    detail: "MIEL-500 · Frasco 500 g",
    quantity: "54",
    icon: Package,
  },
];

export function Hero() {
  return (
    <section className="mx-auto grid w-full max-w-7xl items-center gap-12 px-6 pt-16 pb-20 md:px-10 md:pt-24 md:pb-28 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
      <div className="max-w-xl min-w-0">
        <h1 className="text-5xl leading-[1.04] font-semibold tracking-[-0.045em] text-balance text-foreground sm:text-6xl lg:text-7xl">
          Tu inventario,{" "}
          <span className="text-primary dark:text-violet-300">en orden.</span>
        </h1>
        <p className="mt-7 max-w-lg text-lg leading-8 text-muted-foreground">
          Productos, existencias y movimientos por almacén, en un solo espacio
          de trabajo.
        </p>
        <div className="mt-9 flex flex-col gap-3 sm:flex-row">
          <Button
            asChild
            size="lg"
            className="h-12 min-w-0 rounded-md px-3 text-base whitespace-normal sm:px-6"
          >
            <Link href={Routes.login.path}>
              Iniciar sesión <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
          {env.TRUSTED_PROXY_IP_HEADER && (
            <Button
              asChild
              size="lg"
              variant="outline"
              className="h-12 min-w-0 rounded-md px-3 text-base whitespace-normal sm:px-6"
            >
              <Link href={Routes.demo.path}>
                Probar demo
                <ArrowRight aria-hidden="true" className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          )}
        </div>
        <p className="mt-5 text-sm text-muted-foreground">
          ¿Quieres saber más?{" "}
          <a
            className="font-medium text-primary underline underline-offset-4 dark:text-violet-300"
            href={getWhatsAppUrl(WA_MSG_COMENZAR)}
            target="_blank"
            rel="noopener noreferrer"
          >
            Contacta por WhatsApp
          </a>
        </p>
      </div>

      <div className="relative min-w-0 lg:pl-6">
        <div className="absolute -top-5 -right-6 -z-10 h-32 w-32 rounded-full bg-primary/10 sm:top-0 sm:right-4" />
        <div className="overflow-hidden rounded-xl border border-border bg-card shadow-xl shadow-primary/10">
          <div className="flex items-center justify-between border-b border-border px-5 py-4 sm:px-7">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-primary/10 p-2 text-primary dark:text-violet-300">
                <Warehouse className="h-5 w-5" />
              </div>
              <div>
                <p className="font-semibold">Almacén central</p>
                <p className="text-xs text-muted-foreground">
                  Vista de inventario
                </p>
              </div>
            </div>
            <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary dark:text-violet-300">
              Ejemplo ilustrativo
            </span>
          </div>
          <div className="px-5 py-5 sm:px-7">
            <div className="mb-4 flex items-end justify-between">
              <div>
                <p className="text-sm text-muted-foreground">
                  Productos registrados
                </p>
                <p className="mt-1 text-3xl font-semibold tracking-tight tabular-nums">
                  03
                </p>
              </div>
              <Boxes className="mb-1 h-5 w-5 text-muted-foreground" />
            </div>
            <div className="divide-y divide-border border-y border-border">
              {sampleItems.map(({ name, detail, quantity, icon: Icon }) => (
                <div
                  key={name}
                  className="flex items-center justify-between gap-4 py-4"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="rounded-md border border-border p-2 text-muted-foreground">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{name}</p>
                      <p className="mt-1 truncate text-xs text-muted-foreground">
                        {detail}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold tabular-nums">{quantity}</p>
                    <p className="text-xs text-muted-foreground">unidades</p>
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-4 text-xs leading-5 text-muted-foreground">
              La información mostrada es una representación de ejemplo; no
              corresponde a datos de clientes.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
