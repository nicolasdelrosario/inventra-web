"use client";

import Link from "next/link";
import { toast } from "sonner";

import { TypographyH1, TypographyMuted } from "@/components/typography";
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

export function LoginForm({
  className,
  ...props
}: React.ComponentProps<"form">) {
  const { mutateAsync, isPending } = useLogin();

  const form = useLoginForm({
    defaultValues: {
      email: "",
      password: "",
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
      className={cn("flex flex-col gap-6", className)}
      {...props}
    >
      <FieldGroup>
        <div className="flex flex-col items-center gap-1 text-center">
          <TypographyH1>
            Iniciar sesión
          </TypographyH1>
          <TypographyMuted>
            Inicia sesión para acceder a tu cuenta
          </TypographyMuted>
        </div>

        <form.Field name="email">
          {(field) => {
            const hasError = field.state.meta.errors.length > 0;
            return (
              <Field data-invalid={hasError}>
                <FieldLabel htmlFor="login-email">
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
                  placeholder="Correo electrónico"
                  autoComplete="off"
                />
                {hasError && <FieldError errors={field.state.meta.errors} />}
              </Field>
            );
          }}
        </form.Field>

        <form.Field name="password">
          {(field) => {
            const hasError = field.state.meta.errors.length > 0;
            return (
              <Field data-invalid={hasError}>
                <div className="flex items-center">
                  <FieldLabel htmlFor="login-password">Contraseña</FieldLabel>
                  <Link
                    href={Routes.forgotPassword.path}
                    className="ml-auto inline-block text-sm underline-offset-4 hover:underline"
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
                  placeholder="Contraseña"
                  autoComplete="off"
                />
                {hasError && <FieldError errors={field.state.meta.errors} />}
              </Field>
            );
          }}
        </form.Field>

        <Field>
          <Button
            disabled={isPending}
            type="submit"
            className="w-full"
            form="login-form"
          >
            Iniciar sesión
          </Button>
        </Field>
      </FieldGroup>
    </form>
  );
}
