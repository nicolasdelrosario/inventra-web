"use client";

import { motion, type Variants } from "framer-motion";
import Image from "next/image";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { LoginWaveBackground } from "@/components/wave-background";
import { WA_MSG_COMENZAR } from "@/core/constants";
import { Routes } from "@/core/routes";
import { getWhatsAppUrl } from "@/lib/whatsapp";

const containerVariants: Variants = {
  hidden: { opacity: 0, y: 24 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.7, staggerChildren: 0.1 },
  },
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: "easeOut" } },
};

export default function Page() {
  return (
    <div className="relative isolate flex min-h-svh items-center justify-center overflow-hidden bg-background px-4">
      <div className="absolute inset-0 -z-10">
        <LoginWaveBackground />
      </div>

      <div
        className="pointer-events-none absolute inset-0 -z-10"
        aria-hidden="true"
        style={{
          background:
            "radial-gradient(ellipse 70% 80% at 50% 50%, transparent 30%, hsl(var(--background) / 0.55) 100%)",
        }}
      />

      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="w-full max-w-sm"
      >
        <motion.div
          variants={itemVariants}
          className="mb-8 flex justify-center"
        >
          <Link
            href={Routes.home.path}
            className="flex items-center gap-2.5 text-foreground transition-opacity hover:opacity-75"
          >
            <Image
              src="/logo.png"
              alt="Inventra Logo"
              width={48}
              height={48}
              className="h-7 w-7"
            />
            <span className="text-sm font-semibold tracking-[0.25em] uppercase">
              Inventra
            </span>
          </Link>
        </motion.div>

        <motion.div
          variants={itemVariants}
          className="overflow-hidden rounded-2xl border border-border/40 bg-background/75 shadow-2xl backdrop-blur-md dark:border-border/60 dark:bg-background/65"
        >
          <div className="px-7 py-8">
            <h1 className="text-center text-xl font-semibold">Demo no disponible</h1>
            <p className="mt-3 text-center text-sm text-muted-foreground">
              El acceso de demostración no está disponible. Puedes iniciar
              sesión o contactarnos por WhatsApp.
            </p>
            <div className="mt-6 flex flex-col gap-3">
              <Button asChild>
                <Link href={Routes.login.path}>Iniciar sesión</Link>
              </Button>
              <Button asChild variant="outline">
                <Link
                  href={getWhatsAppUrl(WA_MSG_COMENZAR)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Contactar por WhatsApp
                </Link>
              </Button>
            </div>
          </div>
        </motion.div>

      </motion.div>
    </div>
  );
}
