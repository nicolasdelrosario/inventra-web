"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, HelpCircle, MessageCircle } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import {
  TypographyH2,
  TypographyH3,
  TypographyLead,
  TypographyMuted,
  TypographyP,
} from "@/components/typography";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { faqs } from "@/config/landing";
import { WA_MSG_CONSULTAR } from "@/core/constants";
import { getWhatsAppUrl } from "@/lib/whatsapp";

export function Faq() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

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
          <Badge className="mb-4" variant="secondary">
            <HelpCircle className="mr-1 h-3 w-3" />
            FAQ
          </Badge>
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
                    onClick={() => setOpenIndex(isOpen ? null : index)}
                    className="flex w-full items-center justify-between p-4 text-left md:p-6"
                    whileHover={{
                      backgroundColor: "rgba(var(--primary), 0.03)",
                    }}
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

                  <AnimatePresence>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.3, ease: "easeInOut" }}
                        className="overflow-hidden"
                      >
                        <div className="border-t border-border/50 p-4 md:p-6">
                          <motion.div initial={{ y: -10 }} animate={{ y: 0 }}>
                            <TypographyMuted className="text-sm md:text-base">
                              {faq.answer}
                            </TypographyMuted>
                          </motion.div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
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
              Nuestro equipo está disponible para ayudarte. Escríbenos y te
              respondemos a la brevedad.
            </TypographyP>
            <div className="flex flex-col justify-center gap-3 sm:flex-row">
              <Button
                size="lg"
                className="rounded-full px-8 tracking-[0.2em] uppercase"
              >
                <Link href={WA_URL} target="_blank" rel="noopener noreferrer">
                  Contactar Soporte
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
