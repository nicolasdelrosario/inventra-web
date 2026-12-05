"use client";

import { useForm } from "@tanstack/react-form-nextjs";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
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

export function ProfileForm({ profile, readOnly }: { profile: Profile; readOnly: boolean }) {
  const router = useRouter();
  const [saveError, setSaveError] = useState<{ message: string } | null>(null);
  const saveErrorRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (saveError) saveErrorRef.current?.focus();
  }, [saveError]);

  const form = useForm({
    defaultValues: {
      name: profile.name,
      paternalLastName: profile.paternalLastName,
      maternalLastName: profile.maternalLastName,
    },
    validators: { onSubmit: updateProfileSchema },
    onSubmit: async ({ value }) => {
      const result = await api.v1.account.me.patch(value).catch(() => null);
      if (!result?.response) {
        setSaveError({ message: "No se pudo confirmar el guardado. Vuelve a intentarlo." });
        return;
      }
      if (result.error) {
        setSaveError({ message: getApiErrorMessage(result.error, "No se pudo guardar tu cuenta") });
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
        if (readOnly) return;
        setSaveError(null);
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
              {(field) => {
                const invalid = field.state.meta.errors.length > 0;
                const id = `account-${name}`;
                return (
                  <Field data-invalid={invalid}>
                    <FieldLabel htmlFor={id}>{labels[name]}</FieldLabel>
                    <Input
                      id={id}
                      autoComplete={name === "name" ? "given-name" : name === "paternalLastName" ? "family-name" : "additional-name"}
                      maxLength={100}
                      readOnly={readOnly}
                      value={field.state.value}
                      onChange={(event) => field.handleChange(event.target.value)}
                      onBlur={field.handleBlur}
                      aria-invalid={invalid}
                      aria-describedby={invalid ? `${id}-error` : undefined}
                    />
                    <FieldError id={`${id}-error`} errors={field.state.meta.errors} />
                  </Field>
                );
              }}
            </form.Field>
          );
        })}
        <Field>
          <FieldLabel htmlFor="account-email">Correo electrónico</FieldLabel>
          <Input id="account-email" value={profile.email} readOnly />
        </Field>
      </FieldGroup>
      {!readOnly && (
        <div className="grid justify-items-start gap-3">
          <FieldError
            ref={saveErrorRef}
            tabIndex={-1}
            className="scroll-my-20 rounded-sm text-sm wrap-anywhere focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
          >
            {saveError?.message}
          </FieldError>
          <form.Subscribe selector={(state) => state.isSubmitting}>
            {(isSubmitting) => (
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? <><Spinner /> Guardando…</> : "Guardar cambios"}
              </Button>
            )}
          </form.Subscribe>
        </div>
      )}
    </form>
  );
}
