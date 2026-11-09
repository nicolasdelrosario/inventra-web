import Image from "next/image";
import Link from "next/link";

import { Routes } from "@/core/routes";

export function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="min-h-svh bg-background text-foreground">
      <div className="mx-auto flex min-h-svh w-full max-w-7xl flex-col px-6 py-6 sm:px-10 sm:py-8">
        <Link
          href={Routes.home.path}
          className="flex w-fit items-center gap-3 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
        >
          <Image
            src="/logo.png"
            alt=""
            width={40}
            height={40}
            className="size-9 rounded-md border border-border p-1"
            priority
          />
          <span className="text-base font-semibold tracking-wide">
            Inventra
          </span>
        </Link>
        <div className="grid flex-1 items-center gap-12 py-12 lg:grid-cols-[1fr_0.8fr] lg:gap-24">
          <section className="hidden max-w-xl lg:block">
            <p className="text-4xl leading-[1.06] font-semibold tracking-[-0.04em] text-balance sm:text-5xl">
              Tu inventario,{" "}
              <span className="text-primary dark:text-violet-300">
                en orden.
              </span>
            </p>
            <p className="mt-6 max-w-lg text-lg leading-8 text-muted-foreground">
              Productos, existencias y movimientos por almacén, en un solo
              espacio de trabajo.
            </p>
          </section>
          <section className="w-full max-w-lg lg:justify-self-end">
            {children}
          </section>
        </div>
      </div>
    </main>
  );
}
