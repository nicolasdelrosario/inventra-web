import { Cta } from "@/components/layout/cta";
import { Faq } from "@/components/layout/faq";
import { Features } from "@/components/layout/features";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { Hero } from "@/components/layout/hero";

export default function Page() {
  return (
    <main>
      <Header />
      <Hero />
      <Features />
      <Cta />
      <Faq />
      <Footer />
    </main>
  );
}
