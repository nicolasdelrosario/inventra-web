"use client";

import { motion, type Variants } from "framer-motion";
import Link from "next/link";
import { useId, useSyncExternalStore } from "react";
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
const noopSubscribe = () => () => {};

export function LoginForm({
  className,
  defaultValues,
  returnTo,
  ...props
}: React.ComponentProps<"form"> & { defaultValues?: Partial<LoginSchema>; returnTo?: string }) {
  const hydrated = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const { mutateAsync, isPending, isSuccess, error } = useLogin(returnTo);
  const busy = isPending || isSuccess;
  const errorId = useId();

  const form = useLoginForm({
    defaultValues: {
      email: defaultValues?.email ?? "",
      password: defaultValues?.password ?? "",
    },
    onSubmit: async (values) => {
      try {
        await mutateAsync(values);
      } catch {
        return;
      }

      form.reset();
      toast.success("Inicio de sesión exitoso");
    },
  });

  return (
    <form
      {...props}
      id="login-form"
      method="post"
      onSubmit={(e) => {
        e.preventDefault();
        e.stopPropagation();
        if (hydrated && !busy && !form.state.isSubmitting) void form.handleSubmit();
      }}
      className={cn("flex flex-col gap-7", className)}
    >
      <div className="mb-1 space-y-3">
        <h1 className="text-3xl font-semibold tracking-[-0.035em] sm:text-4xl">
          Iniciar sesión
        </h1>
        <TypographyMuted className="leading-7">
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
                    className="text-sm font-medium"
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
                    readOnly={busy}
                    aria-invalid={hasError}
                    placeholder="admin@inventra.com"
                    autoComplete="email"
                    className="h-11 rounded-lg"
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
                      className="text-sm font-medium"
                    >
                      Contraseña
                    </FieldLabel>
                    <Link
                      href={Routes.forgotPassword.path}
                      className="rounded-sm text-sm font-medium text-action-text underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action-text"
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
                    readOnly={busy}
                    type="password"
                    aria-invalid={hasError}
                    placeholder="••••••••"
                    autoComplete="current-password"
                    className="h-11 rounded-lg"
                  />
                  {hasError && <FieldError errors={field.state.meta.errors} />}
                </Field>
              );
            }}
          </form.Field>
        </motion.div>

        <FieldError id={errorId}>{error?.message}</FieldError>
        <motion.div variants={fieldVariants} className="pt-1">
          <Button
            disabled={!hydrated}
            aria-disabled={busy || undefined}
            aria-describedby={error ? errorId : undefined}
            type="submit"
            form="login-form"
            className="w-full aria-disabled:opacity-50"
            size="lg"
          >
            {busy ? (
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
