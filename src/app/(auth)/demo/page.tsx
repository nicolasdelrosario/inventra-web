"use client";

import { motion, type Variants } from "framer-motion";
import Image from "next/image";
import Link from "next/link";

import { LoginWaveBackground } from "@/components/wave-background";
import { Routes } from "@/core/routes";
import { LoginForm } from "@/models/auth/components/login-form";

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
  const demoCredentials = {
    email: "inventra@admin.com",
    password: "KCKpbZtL5x",
  };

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
            <LoginForm defaultValues={demoCredentials} />
          </div>
        </motion.div>

        <motion.p
          variants={itemVariants}
          className="mt-6 text-center text-xs tracking-widest text-foreground/40"
        >
          Al continuar aceptas nuestros{" "}
          <Link
            href="#"
            className="text-foreground/60 underline-offset-4 transition-colors hover:text-foreground hover:underline"
          >
            Términos
          </Link>{" "}
          y{" "}
          <Link
            href="#"
            className="text-foreground/60 underline-offset-4 transition-colors hover:text-foreground hover:underline"
          >
            Privacidad
          </Link>
        </motion.p>
      </motion.div>
    </div>
  );
}
