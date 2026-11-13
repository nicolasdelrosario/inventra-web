import Image from "next/image";
import Link from "next/link";

import { Footer } from "@/components/layout/footer";
import { ThemeToggle } from "@/components/providers/theme-toggle";
import { siteConfig } from "@/config/site";
import { Routes } from "@/core/routes";

type LegalSection = {
  title: string;
  paragraphs: string[];
};

type LegalDocumentProps = {
  title: string;
  description: string;
  updatedAt: string;
  sections: LegalSection[];
};

export function LegalDocument({
  title,
  description,
  updatedAt,
  sections,
}: LegalDocumentProps) {
  return (
    <>
      <header className="border-b border-border">
        <div className="mx-auto flex min-h-20 max-w-7xl items-center justify-between px-6 md:px-10">
          <Link
            href={Routes.home.path}
            className="inline-flex items-center gap-3 rounded-sm font-semibold focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            aria-label="Inventra, inicio"
          >
            <Image
              src="/logo.png"
              alt=""
              width={36}
              height={36}
              className="h-9 w-9"
              priority
            />
            Inventra
          </Link>
          <ThemeToggle />
        </div>
      </header>
      <main className="mx-auto w-full max-w-3xl px-6 py-12 md:px-10 md:py-16">
        <Link
          href={Routes.home.path}
          className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          Volver al inicio
        </Link>
        <h1 className="mt-8 text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
          {title}
        </h1>
        <p className="mt-4 max-w-2xl text-lg leading-8 text-muted-foreground">
          {description}
        </p>
        <p className="mt-6 text-sm text-muted-foreground">
          Última actualización: <time dateTime={updatedAt}>{updatedAt}</time>
        </p>
        <div className="mt-10 divide-y divide-border border-y border-border">
          {sections.map(({ title: sectionTitle, paragraphs }) => (
            <section key={sectionTitle} className="py-7">
              <h2 className="text-lg font-semibold tracking-tight">
                {sectionTitle}
              </h2>
              {paragraphs.map((paragraph) => (
                <p
                  key={paragraph}
                  className="mt-3 leading-7 text-muted-foreground"
                >
                  {paragraph}
                </p>
              ))}
            </section>
          ))}
        </div>
        <section className="mt-10 rounded-lg bg-muted p-5 sm:p-6" aria-label="Contacto">
          <h2 className="font-semibold">¿Tienes alguna consulta?</h2>
          <p className="mt-2 leading-7 text-muted-foreground">
            Puedes contactar a Inventra en{" "}
            <a
              className="break-all text-foreground underline underline-offset-4"
              href={`mailto:${siteConfig.email}`}
            >
              {siteConfig.email}
            </a>{" "}
            o llamando al{" "}
            <a
              className="text-foreground underline underline-offset-4"
              href={`tel:${siteConfig.phone.replaceAll(" ", "")}`}
            >
              {siteConfig.phone}
            </a>
            .
          </p>
        </section>
      </main>
      <Footer />
    </>
  );
}
