"use client";

import { useForm } from "@tanstack/react-form-nextjs";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { getApiErrorMessage } from "@/lib/api-error";
import { api } from "@/lib/eden";
import { updateProfileSchema } from "@/models/account/schemas";

type Profile = {
  name: string;
  paternalLastName: string;
  maternalLastName: string;
  email: string;
};

export function ProfileForm({ profile }: { profile: Profile }) {
  const router = useRouter();
  const form = useForm({
    defaultValues: {
      name: profile.name,
      paternalLastName: profile.paternalLastName,
      maternalLastName: profile.maternalLastName,
    },
    validators: { onSubmit: updateProfileSchema },
    onSubmit: async ({ value }) => {
      const result = await api.v1.account.me.patch(value);
      if (result.error) {
        toast.error(getApiErrorMessage(result.error, "No se pudo guardar tu cuenta"));
        return;
      }
      toast.success("Datos personales actualizados");
      router.refresh();
    },
  });

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        void form.handleSubmit();
      }}
      className="max-w-xl space-y-6"
    >
      <FieldGroup>
        {(["name", "paternalLastName", "maternalLastName"] as const).map((name) => {
          const labels = {
            name: "Nombre",
            paternalLastName: "Apellido paterno",
            maternalLastName: "Apellido materno",
          };
          return (
            <form.Field key={name} name={name}>
              {(field) => (
                <Field data-invalid={field.state.meta.errors.length > 0}>
                  <FieldLabel htmlFor={`account-${name}`}>{labels[name]}</FieldLabel>
                  <Input
                    id={`account-${name}`}
                    autoComplete={name === "name" ? "given-name" : name === "paternalLastName" ? "family-name" : "additional-name"}
                    maxLength={100}
                    value={field.state.value}
                    onChange={(event) => field.handleChange(event.target.value)}
                    onBlur={field.handleBlur}
                    aria-invalid={field.state.meta.errors.length > 0}
                  />
                  <FieldError errors={field.state.meta.errors} />
                </Field>
              )}
            </form.Field>
          );
        })}
        <Field>
          <FieldLabel htmlFor="account-email">Correo electrónico</FieldLabel>
          <Input id="account-email" value={profile.email} readOnly />
        </Field>
      </FieldGroup>
      <form.Subscribe selector={(state) => [state.isSubmitting]}>
        {([isSubmitting]) => (
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? <><Spinner /> Guardando…</> : "Guardar cambios"}
          </Button>
        )}
      </form.Subscribe>
    </form>
  );
}
