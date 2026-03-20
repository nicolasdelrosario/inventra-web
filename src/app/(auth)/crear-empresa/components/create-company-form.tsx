"use client";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { useCreateCompanyForm } from "@/models/companies/forms";
import { useCreateCompany } from "@/models/companies/queries";

export function CreateCompanyForm({
  className,
  ...props
}: React.ComponentProps<"form">) {
  const { mutateAsync, isPending } = useCreateCompany();

  const form = useCreateCompanyForm({
    onSubmit: async (values) => {
      await mutateAsync(values, {
        onSuccess: () => {
          form.reset();
          toast.success("Empresa creada exitosamente.");
        },
        onError: (err) => toast.error(err.message),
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
        <div className="col-span-2 flex flex-col items-center gap-1 text-center">
          <h1 className="text-2xl font-bold">Crea tu empresa</h1>
          <p className="text-sm text-balance text-muted-foreground">
            Configura tu espacio de trabajo en Inventra
          </p>
        </div>

        <form.Field name="name">
          {(field) => {
            const isInvalid =
              field.state.meta.isTouched && !field.state.meta.isValid;

            return (
              <Field data-invalid={isInvalid} className="col-span-2">
                <FieldLabel htmlFor="company-name">
                  Nombre de la empresa{" "}
                  <span className="text-destructive">*</span>
                </FieldLabel>
                <Input
                  id="company-name"
                  name={field.name}
                  value={field.state.value}
                  onChange={(e) => field.handleChange(e.target.value)}
                  onBlur={field.handleBlur}
                  disabled={isPending}
                  aria-invalid={isInvalid}
                  placeholder="Mi empresa S.A.C."
                />
                {isInvalid && <FieldError errors={field.state.meta.errors} />}
              </Field>
            );
          }}
        </form.Field>

        <form.Field name="country">
          {(field) => {
            const isInvalid =
              field.state.meta.isTouched && !field.state.meta.isValid;

            return (
              <Field data-invalid={isInvalid}>
                <FieldLabel htmlFor="company-country">
                  País <span className="text-destructive">*</span>
                </FieldLabel>
                <Input
                  id="company-country"
                  name={field.name}
                  value={field.state.value}
                  onChange={(e) => field.handleChange(e.target.value)}
                  onBlur={field.handleBlur}
                  disabled={isPending}
                  aria-invalid={isInvalid}
                  placeholder="Perú"
                />
                {isInvalid && <FieldError errors={field.state.meta.errors} />}
              </Field>
            );
          }}
        </form.Field>

        <form.Field name="ruc">
          {(field) => {
            const isInvalid =
              field.state.meta.isTouched && !field.state.meta.isValid;

            return (
              <Field data-invalid={isInvalid}>
                <FieldLabel htmlFor="company-ruc">RUC</FieldLabel>
                <Input
                  id="company-ruc"
                  name={field.name}
                  value={field.state.value ?? ""}
                  onChange={(e) => field.handleChange(e.target.value)}
                  onBlur={field.handleBlur}
                  disabled={isPending}
                  aria-invalid={isInvalid}
                  maxLength={11}
                  placeholder="20123456789"
                />
                {isInvalid && <FieldError errors={field.state.meta.errors} />}
              </Field>
            );
          }}
        </form.Field>

        <form.Field name="industry">
          {(field) => {
            const isInvalid =
              field.state.meta.isTouched && !field.state.meta.isValid;

            return (
              <Field data-invalid={isInvalid}>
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
                  aria-invalid={isInvalid}
                  placeholder="Retail, Manufactura, Tecnología…"
                />
                {isInvalid && <FieldError errors={field.state.meta.errors} />}
              </Field>
            );
          }}
        </form.Field>

        <form.Field name="email">
          {(field) => {
            const isInvalid =
              field.state.meta.isTouched && !field.state.meta.isValid;

            return (
              <Field data-invalid={isInvalid}>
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
                  aria-invalid={isInvalid}
                  placeholder="contacto@miempresa.com"
                />
                {isInvalid && <FieldError errors={field.state.meta.errors} />}
              </Field>
            );
          }}
        </form.Field>

        <form.Field name="description">
          {(field) => {
            const isInvalid =
              field.state.meta.isTouched && !field.state.meta.isValid;

            return (
              <Field data-invalid={isInvalid} className="col-span-2">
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
                  aria-invalid={isInvalid}
                  placeholder="Describe brevemente tu empresa..."
                  rows={4}
                />
                {isInvalid && <FieldError errors={field.state.meta.errors} />}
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
            {isPending ? "Creando…" : "Crear empresa"}
          </Button>
        </Field>
      </FieldGroup>
    </form>
  );
}
