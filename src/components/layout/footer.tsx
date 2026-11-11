import Image from "next/image";
import Link from "next/link";

import { TypographyMuted } from "@/components/typography";
import { footerSections, footerSocialLinks } from "@/config/landing";
import { Routes } from "@/core/routes";

export function Footer() {
  return (
    <footer className="border-t border-border px-6 py-10 md:px-10">
      <div className="mx-auto flex max-w-7xl flex-col gap-8 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-sm">
          <Link
            href={Routes.home.path}
            className="inline-flex items-center gap-3 font-semibold"
          >
            <Image
              src="/logo.png"
              alt=""
              width={32}
              height={32}
              className="h-8 w-8"
            />
            Inventra
          </Link>
          <TypographyMuted className="mt-3 text-sm leading-6">
            Productos, existencias y movimientos por almacén en un solo espacio
            de trabajo.
          </TypographyMuted>
        </div>
        <div className="flex flex-wrap gap-x-8 gap-y-4">
          {footerSections
            .filter(({ title }) => title !== "Legal")
            .map(({ title, links }) => (
              <div key={title}>
                <h2 className="mb-3 text-sm font-semibold">{title}</h2>
                <ul className="space-y-2">
                  {links.map(({ href, label }) => (
                    <li key={label}>
                      <Link
                        href={href}
                        className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                      >
                        {label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
        </div>
        <div className="flex gap-4">
          {footerSocialLinks.map(({ icon: Icon, label, href }) => (
            <a
              key={label}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={label}
              className="rounded-sm text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              <Icon aria-hidden className="h-5 w-5" />
            </a>
          ))}
        </div>
      </div>
      <div className="mx-auto mt-8 max-w-7xl border-t border-border pt-5">
        <TypographyMuted className="text-xs">
          © {new Date().getFullYear()} Inventra. Todos los derechos reservados.
        </TypographyMuted>
      </div>
    </footer>
  );
}
