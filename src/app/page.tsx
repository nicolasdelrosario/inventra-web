import { About } from "@/components/layout/about";
import { Cta } from "@/components/layout/cta";
import { Faq } from "@/components/layout/faq";
import { Features } from "@/components/layout/features";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { Hero } from "@/components/layout/hero";
import { Testimonials } from "@/components/layout/testimonials";

export default function Page() {
  return (
    <main>
      <Header />
      <Hero />
      <Features />
      <About />
      <Testimonials />
      <Cta />
      <Faq />
      <Footer />
    </main>
  );
}
