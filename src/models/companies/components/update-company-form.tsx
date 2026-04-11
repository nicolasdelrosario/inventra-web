"use client";

import { useStore } from "@tanstack/react-form-nextjs";
import { UploadCloud } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import {
  TypographyMuted,
  TypographySmall,
} from "@/components/typography";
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
import { CompaniesService } from "@/models/companies/mvc/service";
import { useUpdateCompany } from "@/models/companies/queries";

type Company = Awaited<ReturnType<typeof CompaniesService.getById>>;

type Props = {
  company: Company;
};

export function UpdateCompanyForm({ company }: Props) {
  const { mutateAsync, isPending } = useUpdateCompany();
  const router = useRouter();

  const form = useUpdateCompanyForm({
    defaultValues: {
      name: company?.name ?? "",
      description: company?.description ?? null,
      logoUrl: company?.logoUrl ?? null,
      country: company?.country ?? "",
      ruc: company?.ruc ?? null,
      industry: company?.industry ?? null,
      email: company?.email ?? null,
    },

    onSubmit: async (values) => {
      await mutateAsync(values, {
        onSuccess: () => {
          router.refresh();
          toast.success("Empresa actualizado");
        },
        onError: (err) => toast.error(err.message),
      });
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
          Actualiza el logo, los datos legales y la descripción corporativa de
          tu empresa. Esta información será visible para los usuarios que
          pertenezcan a esta empresa dentro del sistema.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-6">
        <div className="flex items-center gap-6">
          <Avatar className="size-24 border">
            <AvatarImage src={company.logoUrl ?? ""} />
            <AvatarFallback className="text-3xl">
              {company.name.slice(0, 2).toUpperCase()}
            </AvatarFallback>
          </Avatar>

          <label
            htmlFor="logo"
            className="flex flex-1 cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground hover:bg-muted/50"
          >
            <UploadCloud className="mb-2 size-6" />

            <TypographySmall>
              Haz clic para subir un logo o arrástralo aquí
            </TypographySmall>

            <TypographyMuted className="text-xs">
              SVG, PNG, JPG o GIF (max. 800x400px)
            </TypographyMuted>

            <input id="logo" type="file" className="hidden" />
          </label>
        </div>

        <Separator />

        <form
          onSubmit={(e) => {
            e.preventDefault();
            e.stopPropagation();
            form.handleSubmit();
          }}
          className="space-y-6"
        >
          <FieldGroup className="grid gap-4 md:grid-cols-2">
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
                    />

                    {hasError && (
                      <FieldError errors={field.state.meta.errors} />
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
                      disabled={isPending}
                      aria-invalid={hasError}
                      placeholder="País"
                    />

                    {hasError && (
                      <FieldError errors={field.state.meta.errors} />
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
                      value={field.state.value ?? ""}
                      onChange={(e) => field.handleChange(e.target.value)}
                      onBlur={field.handleBlur}
                      disabled={isPending}
                      aria-invalid={hasError}
                      placeholder="RUC"
                    />

                    {hasError && (
                      <FieldError errors={field.state.meta.errors} />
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
                      disabled={isPending}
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
                    <FieldLabel htmlFor="company-email">Email</FieldLabel>

                    <Input
                      id="company-email"
                      name={field.name}
                      value={field.state.value ?? ""}
                      onChange={(e) => field.handleChange(e.target.value)}
                      onBlur={field.handleBlur}
                      disabled={isPending}
                      aria-invalid={hasError}
                      placeholder="Email"
                    />

                    {hasError && (
                      <FieldError errors={field.state.meta.errors} />
                    )}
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
                      Descripción
                    </FieldLabel>

                    <Textarea
                      id="company-description"
                      name={field.name}
                      rows={6}
                      value={field.state.value ?? ""}
                      onChange={(e) => field.handleChange(e.target.value)}
                      onBlur={field.handleBlur}
                      disabled={isPending}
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

          <CardFooter className="px-0">
            <div className="flex w-full justify-end gap-2">
              <Button type="submit" disabled={isPending || !isFormDirty}>
                {isPending ? (
                  <span className="flex items-center gap-2">
                    <Spinner />
                    Guardando...
                  </span>
                ) : (
                  <span>Guardar</span>
                )}
              </Button>
            </div>
          </CardFooter>
        </form>
      </CardContent>
    </Card>
  );
}
