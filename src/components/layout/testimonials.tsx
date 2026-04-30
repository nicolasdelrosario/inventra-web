"use client";

import { motion } from "framer-motion";
import { Quote, Star } from "lucide-react";

import {
  TypographyH2,
  TypographyH3,
  TypographyLead,
  TypographyMuted,
  TypographySmall,
} from "@/components/typography";
import { Card } from "@/components/ui/card";
import { testimonials } from "@/config/landing";

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.15 },
  },
};

const item = {
  hidden: { opacity: 0, y: 30 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5 } },
};

export function Testimonials() {
  return (
    <section id="testimonials" className="w-full px-6 py-16 md:px-8 lg:px-12">
      <div className="mx-auto max-w-6xl">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="mb-12 text-center"
        >
          <TypographyH2 className="mb-4 border-none text-2xl sm:text-3xl md:text-4xl lg:text-5xl">
            Lo que dicen nuestros clientes
          </TypographyH2>
          <TypographyLead className="mx-auto max-w-2xl">
            Empresas de distintos sectores ya gestionan su inventario con
            trazabilidad y control total.
          </TypographyLead>
        </motion.div>

        <motion.div
          variants={container}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true }}
          className="grid grid-cols-1 gap-4 sm:gap-6 md:grid-cols-2"
        >
          {testimonials.map((testimonial, index) => (
            <motion.div key={index} variants={item}>
              <Card className="group relative h-full overflow-hidden border-border bg-card p-4 transition-all duration-300 hover:border-primary/50 sm:p-6">
                <Quote className="absolute top-3 right-3 h-8 w-8 text-muted/10 transition-colors group-hover:text-primary/10 sm:top-4 sm:right-4 sm:h-12 sm:w-12" />

                <div className="relative z-10">
                  <div className="mb-4 flex items-center gap-3 sm:gap-4">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground sm:h-12 sm:w-12 sm:text-base">
                      {testimonial.avatar}
                    </div>
                    <div className="min-w-0 flex-1">
                      <TypographyH3 className="truncate text-sm sm:text-base">
                        {testimonial.name}
                      </TypographyH3>
                      <TypographyMuted className="truncate text-xs sm:text-sm">
                        {testimonial.role}
                      </TypographyMuted>
                    </div>
                  </div>

                  <div className="mb-4 flex gap-1">
                    {Array.from({ length: testimonial.rating }).map((_, i) => (
                      <motion.div
                        key={i}
                        initial={{ opacity: 0, scale: 0 }}
                        whileInView={{ opacity: 1, scale: 1 }}
                        viewport={{ once: true }}
                        transition={{
                          delay: index * 0.15 + i * 0.1,
                          duration: 0.3,
                        }}
                      >
                        <Star className="h-3 w-3 fill-primary text-primary sm:h-4 sm:w-4" />
                      </motion.div>
                    ))}
                  </div>

                  <TypographySmall className="text-sm leading-relaxed font-normal text-muted-foreground sm:text-base">
                    &quot;{testimonial.content}&quot;
                  </TypographySmall>
                </div>
              </Card>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
