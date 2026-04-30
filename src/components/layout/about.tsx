"use client";

import { motion, type Variants } from "framer-motion";

import {
  TypographyH2,
  TypographyH3,
  TypographyLead,
  TypographyMuted,
  TypographyP,
} from "@/components/typography";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { values } from "@/config/landing";

const containerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.15 },
  },
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 30 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, ease: "easeOut" },
  },
};

export function About() {
  return (
    <section id="about" className="w-full px-6 py-16 md:px-8 lg:px-12">
      <div className="mx-auto max-w-7xl">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="mb-16 text-center"
        >
          <Badge className="mb-4">Sobre nosotros</Badge>
          <TypographyH2 className="mb-4 border-none text-3xl md:text-4xl lg:text-5xl">
            Quiénes somos
          </TypographyH2>
          <TypographyLead className="mx-auto max-w-2xl">
            Somos un equipo enfocado en resolver uno de los problemas más
            comunes de las empresas: saber exactamente qué tienen, dónde está y
            cuánto vale su inventario.
          </TypographyLead>
        </motion.div>

        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="grid gap-6 md:grid-cols-2"
        >
          {values.map((value) => {
            const Icon = value.icon;
            return (
              <motion.div key={value.title} variants={itemVariants}>
                <Card className="group h-full border-2 p-6 transition-all hover:border-primary hover:shadow-lg">
                  <div className="mb-4 w-fit rounded-lg bg-primary/10 p-3">
                    <Icon className="h-6 w-6 text-primary transition-transform group-hover:scale-110" />
                  </div>
                  <TypographyH3 className="mb-2">{value.title}</TypographyH3>
                  <TypographyMuted className="leading-relaxed">
                    {value.description}
                  </TypographyMuted>
                </Card>
              </motion.div>
            );
          })}
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.4 }}
          className="mt-16 rounded-lg border-2 border-primary/20 bg-primary/5 p-8 text-center"
        >
          <TypographyH3 className="mb-4">
            ¿Tu empresa ya controla su inventario?
          </TypographyH3>
          <TypographyP className="mx-auto max-w-2xl text-muted-foreground">
            Únete a las empresas que dejaron atrás las hojas de cálculo. Empieza
            gratis y escala cuando lo necesites, sin perder un solo movimiento
            en el camino.
          </TypographyP>
        </motion.div>
      </div>
    </section>
  );
}
