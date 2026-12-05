"use client";

import { type ReactNode, useId } from "react";

import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import type { UnitOfMeasureForm } from "@/models/units-of-measure/forms";

type Props = {
  form: UnitOfMeasureForm;
  children: ReactNode;
};

const unitFields = [
  { name: "name", label: "Nombre", placeholder: "Ej.: Kilogramo" },
  { name: "symbol", label: "Abreviación", placeholder: "Ej.: kg" },
] as const;

export function UnitOfMeasureForm({ form, children }: Props) {
  const formId = useId();
  const activeId = `${formId}-active`;

  return (
    <form
      noValidate
      onSubmit={async (event) => {
        event.preventDefault();
        event.stopPropagation();
        const element = event.currentTarget;
        await form.handleSubmit();
        element.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
      }}
      className="flex min-h-0 flex-1 flex-col"
    >
      <FieldGroup className="min-h-0 flex-1 gap-4 overflow-y-auto px-4 pt-1 pb-4">
        {unitFields.map(({ name, label, placeholder }) => (
          <form.Field name={name} key={name}>
            {(field) => {
              const id = `${formId}-${name}`;
              const hasError = field.state.meta.errors.length > 0;
              return (
                <Field data-invalid={hasError}>
                  <FieldLabel htmlFor={id}>{label}</FieldLabel>
                  <Input
                    id={id}
                    required
                    aria-invalid={hasError || undefined}
                    aria-describedby={hasError ? `${id}-error` : undefined}
                    value={field.state.value}
                    onChange={(event) => field.handleChange(event.target.value)}
                    onBlur={field.handleBlur}
                    placeholder={placeholder}
                  />
                  {hasError && <FieldError id={`${id}-error`} errors={field.state.meta.errors} />}
                </Field>
              );
            }}
          </form.Field>
        ))}

        <form.Field name="isActive">
          {(field) => (
            <Field className="flex flex-row items-start justify-between gap-3 rounded-lg border p-3">
              <div className="space-y-0.5">
                <FieldLabel htmlFor={activeId}>Unidad activa</FieldLabel>
                <FieldDescription id={`${activeId}-help`}>
                  Al desactivarla, deja de aparecer para nuevas asignaciones. Los productos que ya la usan la conservan.
                </FieldDescription>
              </div>
              <Switch
                id={activeId}
                aria-describedby={`${activeId}-help`}
                checked={field.state.value}
                onCheckedChange={field.handleChange}
              />
            </Field>
          )}
        </form.Field>
      </FieldGroup>
      {children}
    </form>
  );
}
