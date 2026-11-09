"use client";

import { motion, useMotionValueEvent, useScroll } from "framer-motion";
import { Menu, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

import { TypographySmall } from "@/components/typography";
import { Button } from "@/components/ui/button";
import { navLinks } from "@/config/landing";
import { WA_MSG_COMENZAR } from "@/core/constants";
import { Routes } from "@/core/routes";
import { getWhatsAppUrl } from "@/lib/whatsapp";

export function Header() {
  const [visible, setVisible] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const { scrollY } = useScroll();

  useMotionValueEvent(scrollY, "change", (latest) => {
    setVisible(latest > 80);
    if (latest <= 80) setMenuOpen(false);
  });

  const WA_URL = getWhatsAppUrl(WA_MSG_COMENZAR);

  return (
    <motion.header
      aria-hidden={!visible}
      initial={{ y: -100, opacity: 0 }}
      animate={visible ? { y: 0, opacity: 1 } : { y: -100, opacity: 0 }}
      transition={{ duration: 0.4, ease: "easeInOut" }}
      inert={!visible}
      className="fixed top-0 right-0 left-0 z-50 flex justify-center px-6 pt-4"
    >
      <div className="w-full max-w-5xl overflow-hidden rounded-2xl border border-border/40 bg-background/80 shadow-lg backdrop-blur-md dark:border-border/60 dark:bg-background/70">
        <div className="flex items-center justify-between px-5 py-3">
          <Link
            href={Routes.home.path}
            className="flex items-center gap-2 text-foreground transition-opacity hover:opacity-80"
          >
            <Image
              src="/logo.png"
              alt="Inventra Logo"
              width={48}
              height={48}
              className="h-6 w-6"
            />
            <TypographySmall className="font-semibold tracking-[0.2em] uppercase">
              Inventra
            </TypographySmall>
          </Link>

          <nav
            className="hidden items-center gap-1 md:flex"
            aria-label="Navegación principal"
          >
            {navLinks.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                className="rounded-full px-4 py-1.5 text-xs font-medium tracking-[0.15em] text-foreground/60 uppercase transition-colors hover:bg-primary/10 hover:text-foreground"
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="ghost"
              className="hidden rounded-full px-5 text-xs tracking-[0.2em] uppercase md:inline-flex"
              asChild
            >
              <Link href={Routes.login.path}>Iniciar sesión</Link>
            </Button>

            <Button
              size="sm"
              className="hidden rounded-full px-5 text-xs tracking-[0.2em] uppercase md:inline-flex"
              asChild
            >
              <Link href={WA_URL} target="_blank" rel="noopener noreferrer">
                Contactar por WhatsApp
              </Link>
            </Button>

            <Button
              size="icon"
              variant="ghost"
              className="h-8 w-8 rounded-full md:hidden"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label={menuOpen ? "Cerrar menú" : "Abrir menú"}
              aria-expanded={menuOpen}
              aria-controls="mobile-navigation"
            >
              <motion.div
                animate={{ rotate: menuOpen ? 90 : 0 }}
                transition={{ duration: 0.2 }}
              >
                {menuOpen ? (
                  <X className="h-4 w-4" />
                ) : (
                  <Menu className="h-4 w-4" />
                )}
              </motion.div>
            </Button>
          </div>
        </div>

        <motion.div
          initial={false}
          id="mobile-navigation"
          aria-hidden={!menuOpen}
          inert={!menuOpen}
          animate={
            menuOpen
              ? { height: "auto", opacity: 1 }
              : { height: 0, opacity: 0 }
          }
          transition={{ duration: 0.3, ease: "easeInOut" }}
          className="overflow-hidden md:hidden"
        >
          <nav
            className="flex flex-col gap-1 border-t border-border/40 px-4 py-3"
            aria-label="Navegación móvil"
          >
            {navLinks.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                onClick={() => setMenuOpen(false)}
                className="rounded-xl px-4 py-2.5 text-xs font-medium tracking-[0.15em] text-foreground/60 uppercase transition-colors hover:bg-primary/10 hover:text-foreground"
              >
                {link.label}
              </Link>
            ))}
            <div className="mt-2 flex flex-col gap-2 pb-1">
              <Button
                size="sm"
                variant="outline"
                className="w-full rounded-full text-xs tracking-[0.2em] uppercase"
                asChild
              >
                <Link href={Routes.login.path}>Iniciar sesión</Link>
              </Button>
              <Button
                size="sm"
                className="w-full rounded-full text-xs tracking-[0.2em] uppercase"
                asChild
              >
                <Link href={WA_URL} target="_blank" rel="noopener noreferrer">
                  Contactar por WhatsApp
                </Link>
              </Button>
            </div>
          </nav>
        </motion.div>
      </div>
    </motion.header>
  );
}
