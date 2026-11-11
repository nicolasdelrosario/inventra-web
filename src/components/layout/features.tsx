import {
  TypographyH2,
  TypographyH3,
  TypographyLead,
  TypographyMuted,
} from "@/components/typography";
import { features } from "@/config/landing";

export function Features() {
  return (
    <section
      id="features"
      className="scroll-mt-8 border-y border-border bg-muted/35 px-6 py-20 md:px-10 md:py-28"
    >
      <div className="mx-auto max-w-7xl">
        <div className="mb-14 grid gap-5 md:grid-cols-[1fr_0.65fr] md:items-end">
          <TypographyH2 className="max-w-2xl border-none text-4xl font-semibold tracking-tight md:text-5xl">
            Todo lo que necesitas para llevar el control
          </TypographyH2>
          <TypographyLead className="max-w-xl text-base">
            Organiza productos, ubicaciones y movimientos con información clara
            para tu operación diaria.
          </TypographyLead>
        </div>
        <div className="grid gap-x-12 md:grid-cols-2 lg:grid-cols-3">
          {features.map(({ icon: Icon, title, description }, index) => (
            <article
              key={title}
              className="border-t border-border py-7 md:py-9"
            >
              <div className="mb-5 flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary dark:text-violet-300">
                  <Icon aria-hidden className="h-5 w-5" />
                </span>
                <span className="text-xs font-medium text-muted-foreground tabular-nums">
                  0{index + 1}
                </span>
              </div>
              <TypographyH3 className="mb-2 text-xl font-semibold">
                {title}
              </TypographyH3>
              <TypographyMuted className="max-w-sm text-sm leading-6">
                {description}
              </TypographyMuted>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
