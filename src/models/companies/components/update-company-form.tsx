"use client";

import { useStore } from "@tanstack/react-form-nextjs";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { useUpdateCompanyForm } from "@/models/companies/forms";
import type { CompaniesService } from "@/models/companies/mvc/service";
import { useUpdateCompany } from "@/models/companies/queries";
import type { CreateCompanySchema } from "@/models/companies/schemas";

type Company = Awaited<ReturnType<typeof CompaniesService.getById>>;
type CompanyFields = Omit<CreateCompanySchema, "logoUrl">;

type Props = {
  company: Company;
};

function companyFormValues({ name, description, country, ruc, industry, email }: CompanyFields) {
  return { name, description, country, ruc, industry, email };
}

export function UpdateCompanyForm({ company }: Props) {
  const { mutateAsync, isPending, error, reset } = useUpdateCompany();
  const router = useRouter();

  const form = useUpdateCompanyForm({
    defaultValues: companyFormValues(company),
    onSubmit: async (values) => {
      try {
        const saved = await mutateAsync(values);
        form.reset(companyFormValues(saved));
        router.refresh();
        toast.success("Empresa actualizada");
      } catch {
        // La mutación conserva el error junto a la acción de guardar.
      }
    },
  });

  const isFormDirty = useStore(form.store, (s) =>
    Object.values(s.fieldMeta).some((meta) => !meta.isDefaultValue)
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>Información de la empresa</CardTitle>

        <CardDescription>
          Actualiza los datos legales y la descripción corporativa de
          tu empresa. Esta información será visible para los usuarios que
          pertenezcan a esta empresa dentro del sistema.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-6">
        <div>
          <Avatar className="size-24 border">
            <AvatarImage src={company.logoUrl ?? ""} />
            <AvatarFallback className="text-3xl">
              {company.name.slice(0, 2).toUpperCase()}
            </AvatarFallback>
          </Avatar>

        </div>

        <Separator />

        <form
          noValidate
          onChange={() => {
            if (error) reset();
          }}
          onSubmit={(e) => {
            e.preventDefault();
            e.stopPropagation();
            if (isFormDirty && !isPending) void form.handleSubmit();
          }}
          className="space-y-6"
        >
          <FieldGroup className="grid gap-4 md:grid-cols-2">
            <form.Field name="name">
              {(field) => {
                const hasError = field.state.meta.errors.length > 0;

                return (
                  <Field data-invalid={hasError} className="md:col-span-2">
                    <FieldLabel htmlFor="company-name">Nombre</FieldLabel>

                    <Input
                      id="company-name"
                      name={field.name}
                      value={field.state.value}
                      onChange={(e) => field.handleChange(e.target.value)}
                      onBlur={field.handleBlur}
                      readOnly={isPending}
                      aria-invalid={hasError}
                      aria-describedby={hasError ? "company-name-error" : undefined}
                      placeholder="Nombre"
                    />

                    {hasError && (
                      <FieldError id="company-name-error" errors={field.state.meta.errors} />
                    )}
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
                      value={field.state.value ?? ""}
                      onChange={(e) => field.handleChange(e.target.value)}
                      onBlur={field.handleBlur}
                      readOnly={isPending}
                      aria-invalid={hasError}
                      aria-describedby={hasError ? "company-country-error" : undefined}
                      placeholder="País"
                    />

                    {hasError && (
                      <FieldError id="company-country-error" errors={field.state.meta.errors} />
                    )}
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
                      inputMode="numeric"
                      value={field.state.value ?? ""}
                      onChange={(e) => field.handleChange(e.target.value)}
                      onBlur={field.handleBlur}
                      readOnly={isPending}
                      aria-invalid={hasError}
                      aria-describedby={hasError ? "company-ruc-error" : undefined}
                      placeholder="RUC"
                    />

                    {hasError && (
                      <FieldError id="company-ruc-error" errors={field.state.meta.errors} />
                    )}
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
                      Industria
                    </FieldLabel>

                    <Input
                      id="company-industry"
                      name={field.name}
                      value={field.state.value ?? ""}
                      onChange={(e) => field.handleChange(e.target.value)}
                      onBlur={field.handleBlur}
                      readOnly={isPending}
                      aria-invalid={hasError}
                      placeholder="Industria"
                    />

                    {hasError && (
                      <FieldError errors={field.state.meta.errors} />
                    )}
                  </Field>
                );
              }}
            </form.Field>

            <form.Field name="email">
              {(field) => {
                const hasError = field.state.meta.errors.length > 0;

                return (
                  <Field data-invalid={hasError}>
                    <FieldLabel htmlFor="company-email">Correo de contacto</FieldLabel>

                    <Input
                      id="company-email"
                      name={field.name}
                      type="email"
                      value={field.state.value ?? ""}
                      onChange={(e) => field.handleChange(e.target.value)}
                      onBlur={field.handleBlur}
                      readOnly={isPending}
                      aria-invalid={hasError}
                      aria-describedby={hasError ? "company-email-error" : undefined}
                    />

                    {hasError && (
                      <FieldError id="company-email-error" errors={field.state.meta.errors} />
                    )}
                  </Field>
                );
              }}
            </form.Field>

            <form.Field name="description">
              {(field) => {
                const hasError = field.state.meta.errors.length > 0;

                return (
                  <Field data-invalid={hasError} className="md:col-span-2">
                    <FieldLabel htmlFor="company-description">
                      Descripción
                    </FieldLabel>

                    <Textarea
                      id="company-description"
                      name={field.name}
                      rows={6}
                      value={field.state.value ?? ""}
                      onChange={(e) => field.handleChange(e.target.value)}
                      onBlur={field.handleBlur}
                      readOnly={isPending}
                      aria-invalid={hasError}
                      placeholder="Descripción"
                    />

                    {hasError && (
                      <FieldError errors={field.state.meta.errors} />
                    )}

                    <FieldDescription>
                      Describe brevemente a tu empresa, su actividad principal y
                      el tipo de productos o servicios que ofrece.
                    </FieldDescription>
                  </Field>
                );
              }}
            </form.Field>
          </FieldGroup>

          <CardFooter className="flex-col items-stretch gap-2 px-0">
            <FieldError id="company-save-error">{error?.message}</FieldError>
            <Button
              type="submit"
              aria-disabled={isPending || !isFormDirty}
              aria-describedby={error ? "company-save-error" : undefined}
              className="self-end aria-disabled:opacity-50"
            >
              {isPending ? <><Spinner aria-hidden="true" /> Guardando…</> : "Guardar cambios"}
            </Button>
          </CardFooter>
        </form>
      </CardContent>
    </Card>
  );
}
