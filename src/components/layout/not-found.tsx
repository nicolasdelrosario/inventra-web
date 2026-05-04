"use client";

import { motion, type Variants } from "framer-motion";
import { ArrowLeft, PackageX } from "lucide-react";
import Link from "next/link";

import {
  TypographyH1,
  TypographyLead,
  TypographyMuted,
} from "@/components/typography";
import { Button } from "@/components/ui/button";
import { Routes } from "@/core/routes";

const floatingVariants: Variants = {
  initial: { y: 0 },
  animate: {
    y: [-8, 8, -8],
    transition: {
      duration: 4,
      repeat: Infinity,
      ease: "easeInOut",
    },
  },
};

const containerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.12,
      delayChildren: 0.1,
    },
  },
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 24 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.6,
      ease: "easeOut",
    },
  },
};

export default function NotFound() {
  return (
    <main className="relative isolate flex min-h-screen w-full flex-col items-center justify-center overflow-hidden bg-background px-6 text-center">
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute top-0 left-1/2 h-125 w-125 -translate-x-1/2 rounded-full bg-primary/5 blur-[120px] dark:bg-primary/10" />
        <div className="absolute right-0 bottom-0 h-100 w-100 rounded-full bg-primary/3 blur-[100px] dark:bg-primary/8" />
        <div className="absolute bottom-0 left-0 h-75 w-75 rounded-full bg-primary/3 blur-[100px] dark:bg-primary/6" />
      </div>

      <div className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(to_right,#80808008_1px,transparent_1px),linear-gradient(to_bottom,#80808008_1px,transparent_1px)] bg-size-[32px_32px]" />

      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="flex flex-col items-center"
      >
        <motion.div
          variants={floatingVariants}
          initial="initial"
          animate="animate"
          className="mb-8"
        >
          <div className="relative">
            <div className="absolute inset-0 rounded-full bg-primary/10 blur-xl" />
            <div className="relative rounded-2xl border border-border/40 bg-background/80 p-6 backdrop-blur-sm dark:border-border/60 dark:bg-background/60">
              <PackageX className="h-14 w-14 text-primary" strokeWidth={1.5} />
            </div>
          </div>
        </motion.div>

        <motion.div variants={itemVariants} className="mb-4">
          <span className="bg-linear-to-r from-primary via-primary/60 to-foreground/40 bg-clip-text text-[10rem] leading-none font-bold tracking-tighter text-transparent md:text-[14rem]">
            404
          </span>
        </motion.div>

        <motion.div variants={itemVariants} className="mb-4">
          <TypographyH1 className="text-2xl md:text-4xl">
            Página no encontrada
          </TypographyH1>
        </motion.div>

        <motion.div variants={itemVariants} className="mb-10">
          <TypographyLead className="mx-auto max-w-md text-foreground/60">
            La página que buscas no existe o fue movida. Verifica la URL o
            regresa al inicio.
          </TypographyLead>
        </motion.div>

        <motion.div
          variants={itemVariants}
          className="flex flex-col items-center gap-3 sm:flex-row"
        >
          <Button
            asChild
            size="lg"
            className="group gap-2 rounded-full px-8 tracking-[0.2em] uppercase"
          >
            <Link href={Routes.home.path}>
              <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
              Volver al inicio
            </Link>
          </Button>
          <Button
            asChild
            size="lg"
            variant="outline"
            className="rounded-full border-border/40 bg-background/60 px-8 tracking-[0.2em] uppercase backdrop-blur dark:border-border/60 dark:bg-background/40"
          >
            <Link href={Routes.demo.path}>Ver demo</Link>
          </Button>
        </motion.div>

        <motion.div
          variants={itemVariants}
          className="mt-16 flex items-center gap-4"
        >
          <div className="h-px w-16 bg-border/40" />
          <TypographyMuted className="text-xs tracking-[0.2em] uppercase">
            Inventra
          </TypographyMuted>
          <div className="h-px w-16 bg-border/40" />
        </motion.div>
      </motion.div>
    </main>
  );
}
