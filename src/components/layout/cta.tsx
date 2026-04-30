"use client";

import { motion } from "framer-motion";
import { ArrowRight, MessageSquare } from "lucide-react";
import Link from "next/link";

import {
  TypographyH2,
  TypographyLead,
  TypographyMuted,
} from "@/components/typography";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { WA_MSG_COMENZAR } from "@/core/constants";
import { Routes } from "@/core/routes";
import { getWhatsAppUrl } from "@/lib/whatsapp";

export function Cta() {
  const WA_URL = getWhatsAppUrl(WA_MSG_COMENZAR);

  return (
    <section className="w-full px-6 py-16 md:px-8 lg:px-12">
      <div className="mx-auto max-w-5xl">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
        >
          <Card className="relative overflow-hidden border-border bg-card">
            {/* Grid pattern */}
            <div className="`bg-size-[24px_24px] absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)]" />
            {/* Gradient overlay */}
            <div className="absolute inset-0 bg-linear-to-br from-primary/5 via-transparent to-accent/5" />

            <div className="relative z-10 p-8 text-center md:p-12 lg:p-16">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.2, duration: 0.6 }}
              >
                <TypographyH2 className="mb-6 border-none text-3xl md:text-4xl lg:text-5xl">
                  ¿Listo para tomar el control de tu inventario?
                </TypographyH2>

                <TypographyLead className="mx-auto mb-8 max-w-2xl">
                  Centraliza tus almacenes, productos y movimientos en una sola
                  plataforma. Empieza hoy y dale a tu equipo la visibilidad que
                  necesita para operar con confianza.
                </TypographyLead>

                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.4, duration: 0.6 }}
                  className="flex flex-col justify-center gap-4 sm:flex-row"
                >
                  <Button
                    asChild
                    size="lg"
                    className="group w-full gap-2 rounded-full px-8 tracking-[0.2em] uppercase sm:w-auto"
                  >
                    <Link
                      href={WA_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Comenzar ahora
                      <MessageSquare className="h-4 w-4 transition-transform group-hover:scale-110" />
                    </Link>
                  </Button>
                  <Button
                    asChild
                    size="lg"
                    variant="outline"
                    className="group w-full gap-2 rounded-full border-border/40 bg-background/60 px-8 tracking-[0.2em] uppercase backdrop-blur sm:w-auto"
                  >
                    <Link href={Routes.demo.path}>
                      Ver demo
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                    </Link>
                  </Button>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0 }}
                  whileInView={{ opacity: 1 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.6, duration: 0.6 }}
                  className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row sm:gap-8"
                >
                  <div className="flex items-center gap-2">
                    <div className="h-2 w-2 animate-pulse rounded-full bg-primary" />
                    <TypographyMuted>Incorporación inmediata</TypographyMuted>
                  </div>
                  <TypographyMuted>
                    Soporte disponible en menos de 24 h
                  </TypographyMuted>
                </motion.div>
              </motion.div>
            </div>
          </Card>
        </motion.div>
      </div>
    </section>
  );
}
