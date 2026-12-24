import { MessageSquare } from "lucide-react";
import Link from "next/link";

import { IsoBox } from "@/components/layout/iso-box";
import { TypographyH2, TypographyLead } from "@/components/typography";
import { Button } from "@/components/ui/button";
import { WA_MSG_COMENZAR } from "@/core/constants";
import { getWhatsAppUrl } from "@/lib/whatsapp";

// Centros de las bases, del fondo hacia el frente.
const boxes = [
  [124, 62],
  [93, 80],
  [155, 80],
  [62, 98],
  [124, 98],
  [186, 98],
  [93, 116],
  [155, 116],
  [124, 72],
] as const;

export function Cta() {
  return (
    <section className="mx-auto max-w-7xl px-6 pb-20 md:px-10 md:pb-28">
      <div className="grid grid-cols-1 overflow-hidden rounded-xl bg-primary text-primary-foreground lg:grid-cols-[1.25fr_0.75fr] lg:items-center">
        <div className="px-6 pt-12 md:px-14 md:pt-16 lg:py-20">
          <TypographyH2 className="max-w-xl border-none pb-0 text-4xl leading-[1.08] font-semibold tracking-[-0.03em] text-balance text-primary-foreground md:text-5xl">
            Hablemos de cómo organizas tu inventario
          </TypographyH2>
          <TypographyLead className="mt-5 max-w-lg text-lg leading-8 text-primary-foreground/85">
            Cuéntanos qué necesitas gestionar y te orientamos sobre Inventra.
          </TypographyLead>
          <Button
            asChild
            size="lg"
            className="mt-9 h-12 w-full rounded-md bg-primary-foreground px-3 text-sm text-[oklch(0.398_0.195_277.366)] hover:bg-primary-foreground/90! focus-visible:ring-primary-foreground/60 sm:w-auto sm:px-6 sm:text-base"
          >
            <Link
              href={getWhatsAppUrl(WA_MSG_COMENZAR)}
              target="_blank"
              rel="noopener noreferrer"
            >
              <MessageSquare aria-hidden className="mr-2 h-4 w-4" />
              Contactar por WhatsApp
            </Link>
          </Button>
        </div>
        <svg
          viewBox="30 16 188 118"
          aria-hidden="true"
          className="mx-auto w-full max-w-xs px-6 py-10 lg:max-w-none lg:py-0 lg:pr-14 lg:pl-0"
        >
          {boxes.map(([x, y], index) => (
            <IsoBox key={index} x={x} y={y} tone="inverse" />
          ))}
        </svg>
      </div>
    </section>
  );
}
