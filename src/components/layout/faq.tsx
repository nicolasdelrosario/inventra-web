"use client";

import { ChevronDown } from "lucide-react";
import { useState } from "react";

import { TypographyH2, TypographyLead } from "@/components/typography";
import { faqs } from "@/config/landing";

export function Faq() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  return (
    <section
      id="faq"
      className="scroll-mt-8 border-t border-border px-6 py-20 md:px-10 md:py-28"
    >
      <div className="mx-auto grid max-w-7xl gap-10 md:grid-cols-[0.7fr_1fr] md:gap-16">
        <div>
          <TypographyH2 className="mb-4 border-none text-4xl font-semibold tracking-tight md:text-5xl">
            Preguntas frecuentes
          </TypographyH2>
          <TypographyLead className="text-base">
            Respuestas sobre el uso y el acceso a Inventra.
          </TypographyLead>
        </div>
        <div className="divide-y divide-border border-y border-border">
          {faqs.map(({ question, answer }, index) => {
            const open = openIndex === index;
            return (
              <div key={question}>
                <h3>
                  <button
                    id={`faq-trigger-${index}`}
                    type="button"
                    onClick={() => setOpenIndex(open ? null : index)}
                    aria-expanded={open}
                    aria-controls={`faq-panel-${index}`}
                    className="flex w-full items-center justify-between gap-5 py-5 text-left font-medium hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none dark:hover:text-violet-300"
                  >
                    <span>{question}</span>
                    <ChevronDown
                      aria-hidden
                      className={`h-5 w-5 shrink-0 transition-transform ${open ? "rotate-180" : ""}`}
                    />
                  </button>
                </h3>
                <div
                  id={`faq-panel-${index}`}
                  role="region"
                  aria-labelledby={`faq-trigger-${index}`}
                  hidden={!open}
                  className="pr-10 pb-5 text-sm leading-6 text-muted-foreground"
                >
                  {answer}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
