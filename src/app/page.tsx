import { Cta } from "@/components/layout/cta";
import { Faq } from "@/components/layout/faq";
import { Features } from "@/components/layout/features";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { Hero } from "@/components/layout/hero";

export default function Page() {
  return (
    <>
      <a
        href="#contenido"
        className="sr-only z-60 rounded-md bg-primary px-4 py-3 text-sm font-medium text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Saltar al contenido
      </a>
      <Header />
      <main id="contenido" tabIndex={-1} className="outline-none">
        <Hero />
        <Features />
        <Faq />
        <Cta />
      </main>
      <Footer />
    </>
  );
}
