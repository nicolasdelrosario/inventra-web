"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";

import { TypographyH1, TypographyMuted } from "@/components/typography";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { Routes } from "@/core/routes";
import { cn } from "@/lib/utils";
import { useSwitchCompany } from "@/models/auth/queries";
import { useCreateCompanyForm } from "@/models/companies/forms";
import { useCreateFirstCompany } from "@/models/companies/queries";
import { CreateCompanySchema } from "@/models/companies/schemas";

export function CreateCompanyForm({
  className,
  ...props
}: React.ComponentProps<"form">) {
  const { mutateAsync, isPending, error, data: company } = useCreateFirstCompany();
  const isSubmitting = isPending || company === null;
  const { mutate: activateCompany, error: activationError } = useSwitchCompany();
  const confirmation = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (company) confirmation.current?.focus();
  }, [company]);

  const form = useCreateCompanyForm({
    defaultValues: {
      name: "",
      description: null,
      logoUrl: null,
      country: "",
      ruc: null,
      industry: null,
      email: null,
    },
    onSubmit: async (values: CreateCompanySchema) => {
      try {
        const created = await mutateAsync(values);
        if (created) activateCompany(created.id);
        else window.location.replace(Routes.selectWorkspace.path);
      } catch {
        // La mutación expone el error junto al botón de creación.
      }
    },
  });

  if (company) {
    return (
      <div className="flex flex-col gap-6">
        <div className="space-y-2">
          <TypographyH1
            ref={confirmation}
            tabIndex={-1}
            className="text-left text-3xl font-semibold tracking-tight sm:text-4xl"
          >
            Empresa creada
          </TypographyH1>
          <TypographyMuted className="leading-7 wrap-anywhere">
            {company.name}
          </TypographyMuted>
        </div>
        {activationError && (
          <p id="company-activation-error" role="alert" className="text-sm text-destructive">
            {activationError.message}
          </p>
        )}
        <div className="grid gap-2">
          <Button
            type="button"
            size="lg"
            aria-disabled={!activationError}
            aria-describedby={activationError ? "company-activation-error" : undefined}
            className="aria-disabled:opacity-50"
            onClick={() => {
              if (activationError) activateCompany(company.id);
            }}
          >
            {activationError ? "Reintentar activación" : <><Spinner aria-hidden="true" /> Activando…</>}
          </Button>
          {activationError && (
            <Button asChild variant="outline" size="lg">
              <Link href={Routes.selectWorkspace.path}>Ir a mis empresas</Link>
            </Button>
          )}
        </div>
      </div>
    );
  }

  return (
    <form
      id="create-company-form"
      onSubmit={(e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!isSubmitting) void form.handleSubmit();
      }}
      className={cn("flex flex-col gap-6", className)}
      {...props}
    >
      <FieldGroup className="grid gap-4 md:grid-cols-2">
        <div className="col-span-2 flex flex-col items-start gap-2">
          <TypographyH1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Crea tu empresa
          </TypographyH1>
          <TypographyMuted className="leading-7">
            Configura tu espacio de trabajo en Inventra
          </TypographyMuted>
        </div>

        <form.Field name="name">
          {(field) => {
            const hasError = field.state.meta.errors.length > 0;

            return (
              <Field data-invalid={hasError} className="col-span-2">
                <FieldLabel htmlFor="company-name">Nombre</FieldLabel>
                <Input
                  id="company-name"
                  name={field.name}
                  value={field.state.value}
                  onChange={(e) => field.handleChange(e.target.value)}
                  onBlur={field.handleBlur}
                  disabled={isPending}
                  aria-invalid={hasError}
                  placeholder="Nombre"
                  className="h-11 rounded-lg"
                />
                {hasError && <FieldError errors={field.state.meta.errors} />}
              </Field>
            );
          }}
        </form.Field>

        <form.Field name="country">
          {(field) => {
            const hasError = field.state.meta.errors.length > 0;

            return (
              <Field data-invalid={hasError}>
                <FieldLabel htmlFor="company-country">País</FieldLabel>
                <Input
                  id="company-country"
                  name={field.name}
                  value={field.state.value}
                  onChange={(e) => field.handleChange(e.target.value)}
                  onBlur={field.handleBlur}
                  disabled={isPending}
                  aria-invalid={hasError}
                  placeholder="País"
                  className="h-11 rounded-lg"
                />
                {hasError && <FieldError errors={field.state.meta.errors} />}
              </Field>
            );
          }}
        </form.Field>

        <form.Field name="ruc">
          {(field) => {
            const hasError = field.state.meta.errors.length > 0;

            return (
              <Field data-invalid={hasError}>
                <FieldLabel htmlFor="company-ruc">RUC</FieldLabel>
                <Input
                  id="company-ruc"
                  name={field.name}
                  value={field.state.value ?? ""}
                  onChange={(e) => field.handleChange(e.target.value)}
                  onBlur={field.handleBlur}
                  disabled={isPending}
                  aria-invalid={hasError}
                  maxLength={11}
                  placeholder="RUC"
                  className="h-11 rounded-lg"
                />
                {hasError && <FieldError errors={field.state.meta.errors} />}
              </Field>
            );
          }}
        </form.Field>

        <form.Field name="industry">
          {(field) => {
            const hasError = field.state.meta.errors.length > 0;

            return (
              <Field data-invalid={hasError}>
                <FieldLabel htmlFor="company-industry">
                  Sector / industria
                </FieldLabel>
                <Input
                  id="company-industry"
                  name={field.name}
                  value={field.state.value ?? ""}
                  onChange={(e) => field.handleChange(e.target.value)}
                  onBlur={field.handleBlur}
                  disabled={isPending}
                  aria-invalid={hasError}
                  placeholder="Sector / industria"
                  className="h-11 rounded-lg"
                />
                {hasError && <FieldError errors={field.state.meta.errors} />}
              </Field>
            );
          }}
        </form.Field>

        <form.Field name="email">
          {(field) => {
            const hasError = field.state.meta.errors.length > 0;

            return (
              <Field data-invalid={hasError}>
                <FieldLabel htmlFor="company-email">
                  Email de contacto
                </FieldLabel>
                <Input
                  id="company-email"
                  type="email"
                  name={field.name}
                  value={field.state.value ?? ""}
                  onChange={(e) => field.handleChange(e.target.value)}
                  onBlur={field.handleBlur}
                  disabled={isPending}
                  aria-invalid={hasError}
                  placeholder="Email"
                  className="h-11 rounded-lg"
                />
                {hasError && <FieldError errors={field.state.meta.errors} />}
              </Field>
            );
          }}
        </form.Field>

        <form.Field name="description">
          {(field) => {
            const hasError = field.state.meta.errors.length > 0;

            return (
              <Field data-invalid={hasError} className="col-span-2">
                <FieldLabel htmlFor="company-description">
                  Descripción de la empresa
                </FieldLabel>
                <Textarea
                  id="company-description"
                  name={field.name}
                  value={field.state.value ?? ""}
                  onChange={(e) => field.handleChange(e.target.value)}
                  onBlur={field.handleBlur}
                  disabled={isPending}
                  aria-invalid={hasError}
                  placeholder="Descripción"
                  rows={4}
                  className="rounded-lg"
                />
                {hasError && <FieldError errors={field.state.meta.errors} />}
              </Field>
            );
          }}
        </form.Field>

        <Field className="col-span-2">
          {error && (
            <p id="company-creation-error" role="alert" className="text-sm text-destructive">
              {error.message}
            </p>
          )}
          <Button
            type="submit"
            form="create-company-form"
            aria-disabled={isSubmitting}
            aria-describedby={error ? "company-creation-error" : undefined}
            className="w-full aria-disabled:opacity-50"
            size="lg"
          >
            {isSubmitting ? (
              <span className="flex items-center gap-2">
                <Spinner aria-hidden="true" />
                {company === null ? "Abriendo tus empresas…" : "Creando…"}
              </span>
            ) : (
              <span>Crear</span>
            )}
          </Button>
        </Field>
      </FieldGroup>
    </form>
  );
}
