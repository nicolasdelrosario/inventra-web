import { MessageSquare } from "lucide-react";
import Link from "next/link";

import { TypographyH2, TypographyLead } from "@/components/typography";
import { Button } from "@/components/ui/button";
import { WA_MSG_COMENZAR } from "@/core/constants";
import { getWhatsAppUrl } from "@/lib/whatsapp";

export function Cta() {
  return (
    <section className="px-6 py-20 md:px-10 md:py-28">
      <div className="mx-auto grid max-w-7xl gap-8 rounded-xl bg-primary px-7 py-10 text-primary-foreground md:grid-cols-[1fr_auto] md:items-center md:px-12 md:py-14">
        <div>
          <TypographyH2 className="mb-4 max-w-2xl border-none text-3xl font-semibold tracking-tight text-primary-foreground md:text-4xl">
            Hablemos de cómo organizas tu inventario
          </TypographyH2>
          <TypographyLead className="max-w-2xl text-base text-primary-foreground/85">
            Cuéntanos qué necesitas gestionar y te orientamos sobre Inventra.
          </TypographyLead>
        </div>
        <Button
          asChild
          size="lg"
          variant="secondary"
          className="w-full rounded-md px-6 md:w-auto"
        >
          <Link
            href={getWhatsAppUrl(WA_MSG_COMENZAR)}
            target="_blank"
            rel="noopener noreferrer"
          >
            <MessageSquare className="mr-2 h-4 w-4" />
            Contactar por WhatsApp
          </Link>
        </Button>
      </div>
    </section>
  );
}
