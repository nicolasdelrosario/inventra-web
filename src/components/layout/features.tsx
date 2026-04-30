"use client";

import { motion, type Variants } from "framer-motion";

import {
  TypographyH2,
  TypographyH3,
  TypographyLead,
  TypographyMuted,
} from "@/components/typography";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { features } from "@/config/landing";

const containerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1 },
  },
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 30, scale: 0.95 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.5, ease: "easeOut" },
  },
};

export function Features() {
  return (
    <section id="features" className="w-full px-6 py-16 md:px-8 lg:px-12">
      <div className="mx-auto max-w-7xl">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="mb-16 text-center"
        >
          <Badge className="mb-4">Funcionalidades</Badge>
          <TypographyH2 className="mb-4 border-none text-3xl md:text-4xl lg:text-5xl">
            Todo lo que necesitas para gestionar tu inventario
          </TypographyH2>
          <TypographyLead className="mx-auto max-w-2xl">
            Desde el registro de productos hasta la trazabilidad completa por
            lote y almacén, sin hojas de cálculo ni procesos manuales.
          </TypographyLead>
        </motion.div>

        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="grid gap-6 md:grid-cols-2 lg:grid-cols-3"
        >
          {features.map((feature) => {
            const Icon = feature.icon;
            return (
              <motion.div key={feature.title} variants={itemVariants}>
                <Card className="group relative h-full overflow-visible border-2 p-6 transition-all hover:border-primary hover:shadow-xl">
                  {feature.badge && (
                    <Badge className="absolute -top-2 -right-2">
                      {feature.badge}
                    </Badge>
                  )}

                  <div className="mb-4 w-fit rounded-lg bg-primary/10 p-3 transition-transform group-hover:scale-110">
                    <Icon className="h-6 w-6 text-primary" />
                  </div>

                  <TypographyH3 className="mb-2">{feature.title}</TypographyH3>

                  <TypographyMuted className="mb-4 text-sm leading-relaxed sm:text-sm">
                    {feature.description}
                  </TypographyMuted>
                </Card>
              </motion.div>
            );
          })}
        </motion.div>
      </div>
    </section>
  );
}
