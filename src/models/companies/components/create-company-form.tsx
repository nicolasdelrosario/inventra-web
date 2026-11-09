"use client";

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
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { useCreateCompanyForm } from "@/models/companies/forms";
import { useCreateCompany } from "@/models/companies/queries";
import { CreateCompanySchema } from "@/models/companies/schemas";

export function CreateCompanyForm({
  className,
  ...props
}: React.ComponentProps<"form">) {
  const { mutateAsync, isPending } = useCreateCompany();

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
      await mutateAsync(values, {
        onSuccess: () => {
          form.reset();
          toast.success("Empresa creada exitosamente.");
        },
        onError: (err) => {
          toast.error(err.message);
        },
      });
    },
  });

  return (
    <form
      id="create-company-form"
      onSubmit={(e) => {
        e.preventDefault();
        e.stopPropagation();
        form.handleSubmit();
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
          <Button
            type="submit"
            form="create-company-form"
            disabled={isPending}
            className="w-full"
            size="lg"
          >
            {isPending ? (
              <span className="flex items-center gap-2">
                <Spinner />
                Creando...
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
