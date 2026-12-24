import { featureVisuals } from "@/components/layout/feature-visuals";
import {
  TypographyH2,
  TypographyH3,
  TypographyLead,
  TypographyMuted,
} from "@/components/typography";
import { features } from "@/config/landing";
import { cn } from "@/lib/utils";

// Cada fila combina un artículo ancho y uno estrecho.
const wideFeatures = new Set([0, 3, 4]);

export function Features() {
  return (
    <section
      id="features"
      className="scroll-mt-8 border-y border-rule bg-muted/40 py-20 md:py-28"
    >
      <div className="mx-auto max-w-7xl px-6 md:px-10">
        <div className="mb-14 grid gap-5 md:mb-20 md:grid-cols-[1fr_0.6fr] md:items-end">
          <TypographyH2 className="max-w-3xl border-none pb-0 text-4xl leading-[1.05] font-semibold tracking-[-0.035em] text-balance md:text-6xl">
            Cada unidad, de la compra al reporte
          </TypographyH2>
          <TypographyLead className="max-w-md text-base leading-7">
            Las piezas de Inventra, en el orden en que las usarás. Los ejemplos
            muestran datos ilustrativos.
          </TypographyLead>
        </div>
        <div className="grid gap-x-12 gap-y-14 md:grid-cols-2 lg:grid-cols-12 lg:gap-y-20">
          {features.map(({ id, title, description }, index) => {
            const wide = wideFeatures.has(index);
            const Visual = featureVisuals[id];
            return (
              <article
                key={id}
                className={cn(
                  "flex flex-col gap-8 border-t border-foreground pt-6",
                  wide ? "lg:col-span-7" : "lg:col-span-5"
                )}
              >
                <div className="flex gap-5">
                  <span
                    aria-hidden="true"
                    className="pt-1 font-mono text-sm text-action-text tabular-nums"
                  >
                    0{index + 1}
                  </span>
                  <div>
                    <TypographyH3 className="mb-2 text-2xl font-semibold tracking-tight">
                      {title}
                    </TypographyH3>
                    <TypographyMuted className="max-w-md text-base leading-7">
                      {description}
                    </TypographyMuted>
                  </div>
                </div>
                <div aria-hidden="true" className="mt-auto">
                  <Visual />
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
