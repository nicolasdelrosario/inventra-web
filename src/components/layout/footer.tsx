"use client";

import { motion, useReducedMotion } from "framer-motion";
import { ArrowUp, Mail, MapPin, Phone } from "lucide-react";
import Link from "next/link";

import { TypographyMuted, TypographySmall } from "@/components/typography";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { footerSections, footerSocialLinks } from "@/config/landing";
import { siteConfig } from "@/config/site";

export function Footer() {
  const shouldReduceMotion = useReducedMotion();

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <footer
      aria-labelledby="footer-heading"
      className="w-full border-t border-border bg-card/90 backdrop-blur-xl"
    >
      <h2 id="footer-heading" className="sr-only">
        Pie de página
      </h2>

      <div className="mx-auto max-w-7xl px-6 py-12 md:px-8 lg:px-12">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-5">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="lg:col-span-2"
          >
            <p className="mb-1 text-sm font-semibold tracking-[0.25em] text-foreground uppercase">
              Inventra
            </p>
            <TypographyMuted className="mb-6 max-w-xs text-sm leading-relaxed">
              Gestión de inventario en tiempo real para empresas que necesitan
              trazabilidad, control y precisión en cada movimiento.
            </TypographyMuted>

            <div className="space-y-2">
              {[
                { icon: MapPin, text: siteConfig.address },
                { icon: Phone, text: siteConfig.phone },
                { icon: Mail, text: siteConfig.email },
              ].map(({ icon: Icon, text }) => (
                <div key={text} className="flex items-center gap-2">
                  <Icon className="h-4 w-4 shrink-0 text-muted-foreground" />
                  <TypographySmall className="font-normal text-muted-foreground">
                    {text}
                  </TypographySmall>
                </div>
              ))}
            </div>
          </motion.div>

          {footerSections.map((section, i) => (
            <motion.div
              key={section.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: i * 0.08 }}
            >
              <TypographySmall className="mb-4 block font-semibold text-foreground/90">
                {section.title}
              </TypographySmall>
              <ul className="space-y-2">
                {section.links.map((link) => (
                  <li key={link.label}>
                    <motion.a
                      href={link.href}
                      whileHover={shouldReduceMotion ? undefined : { x: 4 }}
                      className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                    >
                      {link.label}
                    </motion.a>
                  </li>
                ))}
              </ul>
            </motion.div>
          ))}
        </div>

        <motion.div
          initial={{ scaleX: 0 }}
          whileInView={{ scaleX: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8, delay: 0.3 }}
          className="my-8 h-px bg-border/70"
        />

        <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
          <div className="flex gap-2">
            {footerSocialLinks.map((social) => (
              <Button
                key={social.label}
                size="icon"
                variant="ghost"
                className="h-9 w-9 rounded-full border border-border/60 text-muted-foreground hover:bg-primary/10 hover:text-primary"
                aria-label={social.label}
                asChild
              >
                <Link
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <social.icon className="h-4 w-4" aria-hidden />
                </Link>
              </Button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <TypographyMuted className="text-xs">
              © {new Date().getFullYear()} Inventra. Todos los derechos
              reservados.
            </TypographyMuted>
            <Badge variant="outline" className="text-xs">
              v1.0.0
            </Badge>
          </div>

          <Button
            size="icon"
            variant="outline"
            className="h-9 w-9 rounded-full border-border/60"
            onClick={scrollToTop}
            aria-label="Volver arriba"
          >
            <motion.div
              animate={shouldReduceMotion ? undefined : { y: [0, -3, 0] }}
              transition={
                shouldReduceMotion
                  ? undefined
                  : { repeat: Infinity, duration: 1.5 }
              }
            >
              <ArrowUp className="h-4 w-4" aria-hidden />
            </motion.div>
          </Button>
        </div>
      </div>
    </footer>
  );
}
