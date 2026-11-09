import Image from "next/image";
import Link from "next/link";

import { Routes } from "@/core/routes";

export function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="grid min-h-svh grid-rows-[auto_1fr] bg-background lg:grid-cols-[minmax(20rem,0.82fr)_1.18fr] lg:grid-rows-1">
      <aside className="flex min-h-32 flex-col justify-between bg-primary px-6 py-5 text-primary-foreground sm:px-10 sm:py-7 lg:min-h-svh lg:px-14 lg:py-12">
        <Link
          href={Routes.home.path}
          className="flex w-fit items-center gap-3 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary-foreground"
        >
          <Image
            src="/logo.png"
            alt=""
            width={40}
            height={40}
            className="size-9 rounded-md bg-white p-1"
            priority
          />
          <span className="text-base font-semibold tracking-wide">
            Inventra
          </span>
        </Link>
        <div className="hidden max-w-md pb-[10vh] lg:block">
          <p className="max-w-[12ch] text-4xl leading-tight font-semibold tracking-tight xl:text-5xl">
            El inventario de tu empresa, en un solo espacio.
          </p>
          <p className="mt-5 max-w-sm text-base leading-7 text-primary-foreground/80">
            Productos, existencias y movimientos para trabajar con claridad.
          </p>
        </div>
        <div className="hidden text-sm text-primary-foreground/70 lg:block">
          Control de inventario para tu empresa
        </div>
      </aside>
      <section className="flex items-start justify-center px-5 py-10 sm:px-10 sm:py-14 lg:items-center lg:px-14 lg:py-16">
        <div className="w-full max-w-xl">{children}</div>
      </section>
    </main>
  );
}
