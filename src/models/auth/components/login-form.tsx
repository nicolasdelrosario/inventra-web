"use client";

import { motion, type Variants } from "framer-motion";
import Link from "next/link";
import { toast } from "sonner";

import { TypographyMuted } from "@/components/typography";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Routes } from "@/core/routes";
import { cn } from "@/lib/utils";
import { useLoginForm } from "@/models/auth/forms";
import { useLogin } from "@/models/auth/queries";
import { LoginSchema } from "@/models/auth/schemas";

const fieldVariants: Variants = {
  hidden: { opacity: 0, y: 10 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: "easeOut" } },
};

export function LoginForm({
  className,
  defaultValues,
  ...props
}: React.ComponentProps<"form"> & { defaultValues?: Partial<LoginSchema> }) {
  const { mutateAsync, isPending } = useLogin();

  const form = useLoginForm({
    defaultValues: {
      email: defaultValues?.email ?? "",
      password: defaultValues?.password ?? "",
    },
    onSubmit: async (values) => {
      await mutateAsync(values, {
        onSuccess: () => {
          form.reset();
          toast.success("Inicio de sesión exitoso");
        },
        onError: (err) => {
          toast.error(err.message);
        },
      });
    },
  });

  return (
    <form
      id="login-form"
      onSubmit={(e) => {
        e.preventDefault();
        e.stopPropagation();
        form.handleSubmit();
      }}
      className={cn("flex flex-col gap-5", className)}
      {...props}
    >
      <div className="mb-1 space-y-1 text-center">
        <h1 className="text-lg font-semibold tracking-[0.15em] uppercase">
          Iniciar sesión
        </h1>
        <TypographyMuted className="text-xs tracking-[0.08em]">
          Inicia sesión para acceder a tu cuenta
        </TypographyMuted>
      </div>

      <FieldGroup className="gap-4">
        <motion.div variants={fieldVariants}>
          <form.Field name="email">
            {(field) => {
              const hasError = field.state.meta.errors.length > 0;
              return (
                <Field data-invalid={hasError}>
                  <FieldLabel
                    htmlFor="login-email"
                    className="text-xs font-medium tracking-[0.15em] text-foreground/60 uppercase"
                  >
                    Correo electrónico
                  </FieldLabel>
                  <Input
                    id="login-email"
                    type="email"
                    name={field.name}
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value)}
                    onBlur={field.handleBlur}
                    disabled={isPending}
                    aria-invalid={hasError}
                    placeholder="admin@inventra.com"
                    autoComplete="off"
                    className="rounded-xl border-border/40 bg-background/60 backdrop-blur-sm transition-colors focus:border-primary/50 focus:bg-background/80"
                  />
                  {hasError && <FieldError errors={field.state.meta.errors} />}
                </Field>
              );
            }}
          </form.Field>
        </motion.div>

        <motion.div variants={fieldVariants}>
          <form.Field name="password">
            {(field) => {
              const hasError = field.state.meta.errors.length > 0;
              return (
                <Field data-invalid={hasError}>
                  <div className="flex items-center justify-between">
                    <FieldLabel
                      htmlFor="login-password"
                      className="text-xs font-medium tracking-[0.15em] text-foreground/60 uppercase"
                    >
                      Contraseña
                    </FieldLabel>
                    <Link
                      href={Routes.forgotPassword.path}
                      className="text-xs tracking-[0.08em] text-foreground/40 underline-offset-4 transition-colors hover:text-foreground/70 hover:underline"
                    >
                      ¿Olvidaste tu contraseña?
                    </Link>
                  </div>
                  <Input
                    id="login-password"
                    name={field.name}
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value)}
                    onBlur={field.handleBlur}
                    disabled={isPending}
                    type="password"
                    aria-invalid={hasError}
                    placeholder="••••••••"
                    autoComplete="off"
                    className="rounded-xl border-border/40 bg-background/60 backdrop-blur-sm transition-colors focus:border-primary/50 focus:bg-background/80"
                  />
                  {hasError && <FieldError errors={field.state.meta.errors} />}
                </Field>
              );
            }}
          </form.Field>
        </motion.div>

        <motion.div variants={fieldVariants} className="pt-1">
          <Button
            disabled={isPending}
            type="submit"
            form="login-form"
            className="w-full rounded-full tracking-[0.2em] uppercase"
            size="sm"
          >
            {isPending ? (
              <span className="flex items-center gap-2">
                <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
                Ingresando…
              </span>
            ) : (
              "Iniciar sesión"
            )}
          </Button>
        </motion.div>
      </FieldGroup>
    </form>
  );
}
