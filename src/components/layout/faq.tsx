"use client";

import { motion, useReducedMotion } from "framer-motion";
import { ChevronDown, MessageCircle } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import {
  TypographyH2,
  TypographyH3,
  TypographyLead,
  TypographyMuted,
  TypographyP,
} from "@/components/typography";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { faqs } from "@/config/landing";
import { WA_MSG_CONSULTAR } from "@/core/constants";
import { getWhatsAppUrl } from "@/lib/whatsapp";

export function Faq() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const shouldReduceMotion = useReducedMotion();

  const WA_URL = getWhatsAppUrl(WA_MSG_CONSULTAR);

  return (
    <section
      id="faq"
      className="w-full bg-linear-to-b from-background to-muted/30 px-6 py-16 md:px-8 md:py-24 lg:px-12"
    >
      <div className="mx-auto max-w-4xl">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="mb-12 text-center md:mb-16"
        >
          <TypographyH2 className="mb-4 border-none text-3xl md:text-4xl lg:text-5xl">
            Preguntas frecuentes
          </TypographyH2>
          <TypographyLead className="mx-auto max-w-2xl">
            ¿Tienes dudas sobre cómo funciona el sistema? Aquí respondemos las
            más comunes. Si no encuentras lo que buscas, escríbenos.
          </TypographyLead>
        </motion.div>

        <div className="space-y-4">
          {faqs.map((faq, index) => {
            const isOpen = openIndex === index;

            return (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1, duration: 0.4 }}
              >
                <Card className="overflow-hidden border-border/50 bg-card transition-all hover:border-primary/50 hover:shadow-md">
                  <motion.button
                    id={`faq-trigger-${index}`}
                    type="button"
                    onClick={() => setOpenIndex(isOpen ? null : index)}
                    aria-expanded={isOpen}
                    aria-controls={`faq-panel-${index}`}
                    className="flex w-full items-center justify-between p-4 text-left transition-colors hover:bg-primary/5 md:p-6"
                  >
                    <span className="pr-4 text-base font-semibold md:text-lg">
                      {faq.question}
                    </span>
                    <motion.div
                      animate={{ rotate: isOpen ? 180 : 0 }}
                      transition={{ duration: 0.3, ease: "easeInOut" }}
                      className="shrink-0"
                    >
                      <ChevronDown className="h-5 w-5 text-muted-foreground" />
                    </motion.div>
                  </motion.button>

                  <motion.div
                    id={`faq-panel-${index}`}
                    role="region"
                    aria-labelledby={`faq-trigger-${index}`}
                    aria-hidden={!isOpen}
                    inert={!isOpen}
                    initial={false}
                    animate={{ height: isOpen ? "auto" : 0, opacity: isOpen ? 1 : 0 }}
                    transition={{
                      duration: shouldReduceMotion ? 0 : 0.3,
                      ease: "easeInOut",
                    }}
                    className="overflow-hidden"
                  >
                    <div className="border-t border-border/50 p-4 md:p-6">
                      <TypographyMuted className="text-sm md:text-base">
                        {faq.answer}
                      </TypographyMuted>
                    </div>
                  </motion.div>
                </Card>
              </motion.div>
            );
          })}
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8 }}
          className="mt-12 text-center md:mt-16"
        >
          <Card className="border-border/50 bg-linear-to-br from-card to-muted/30 p-6 md:p-8">
            <MessageCircle className="mx-auto mb-4 h-12 w-12 text-primary" />
            <TypographyH3 className="mb-2">¿Aún tienes preguntas?</TypographyH3>
            <TypographyP className="mb-6 text-muted-foreground">
              Si necesitas más información, puedes contactarnos por WhatsApp.
            </TypographyP>
            <div className="flex flex-col justify-center gap-3 sm:flex-row">
              <Button
                asChild
                size="lg"
                className="rounded-full px-8 tracking-[0.2em] uppercase"
              >
                <Link href={WA_URL} target="_blank" rel="noopener noreferrer">
                  Contactar soporte por WhatsApp
                </Link>
              </Button>
              {/*<Button
                size="lg"
                variant="outline"
                className="rounded-full border-border/40 bg-background/60 px-8 tracking-[0.2em] uppercase backdrop-blur"
              >
                Ver documentación
              </Button>*/}
            </div>
          </Card>
        </motion.div>
      </div>
    </section>
  );
}
