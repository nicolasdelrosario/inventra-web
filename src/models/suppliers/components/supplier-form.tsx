"use client";

import * as React from "react";

import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import type { SupplierForm } from "@/models/suppliers/forms";

type Props = {
  form: SupplierForm;
  children: React.ReactNode;
};

export function SupplierForm({ form, children }: Props) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        e.stopPropagation();
        form.handleSubmit();
      }}
      className="flex flex-col gap-4 overflow-y-auto px-4"
    >
      <FieldGroup>
        <form.Field name="name">
          {(field) => {
            const hasError = field.state.meta.errors.length > 0;

            return (
              <Field data-invalid={hasError}>
                <FieldLabel htmlFor={field.name}>Nombre</FieldLabel>

                <Input
                  id={field.name}
                  value={field.state.value}
                  onChange={(e) => field.handleChange(e.target.value)}
                  onBlur={field.handleBlur}
                />

                {hasError && <FieldError errors={field.state.meta.errors} />}
              </Field>
            );
          }}
        </form.Field>

        <form.Field name="contact">
          {(field) => (
            <Field data-invalid={!field.state.meta.isValid}>
              <FieldLabel htmlFor={field.name}>Contacto</FieldLabel>

              <Input
                id={field.name}
                aria-invalid={!field.state.meta.isValid}
                value={field.state.value ?? ""}
                onChange={(e) => field.handleChange(e.target.value || null)}
              />
              <FieldError errors={field.state.meta.errors} />
            </Field>
          )}
        </form.Field>

        <form.Field name="ruc">
          {(field) => {
            const hasError = field.state.meta.errors.length > 0;

            return (
              <Field data-invalid={hasError}>
                <FieldLabel htmlFor={field.name}>RUC</FieldLabel>

                <Input
                  id={field.name}
                  inputMode="numeric"
                  aria-invalid={hasError}
                  value={field.state.value ?? ""}
                  onChange={(e) => field.handleChange(e.target.value || null)}
                  onBlur={field.handleBlur}
                />

                {hasError && <FieldError errors={field.state.meta.errors} />}
              </Field>
            );
          }}
        </form.Field>

        <form.Field name="email">
          {(field) => (
            <Field data-invalid={!field.state.meta.isValid}>
              <FieldLabel htmlFor={field.name}>Correo electrónico</FieldLabel>

              <Input
                id={field.name}
                inputMode="email"
                aria-invalid={!field.state.meta.isValid}
                value={field.state.value ?? ""}
                onChange={(e) => field.handleChange(e.target.value || null)}
              />
              <FieldError errors={field.state.meta.errors} />
            </Field>
          )}
        </form.Field>

        <form.Field name="phone">
          {(field) => (
            <Field data-invalid={!field.state.meta.isValid}>
              <FieldLabel htmlFor={field.name}>Teléfono</FieldLabel>

              <Input
                id={field.name}
                type="tel"
                aria-invalid={!field.state.meta.isValid}
                value={field.state.value ?? ""}
                onChange={(e) => field.handleChange(e.target.value || null)}
              />
              <FieldError errors={field.state.meta.errors} />
            </Field>
          )}
        </form.Field>

        <form.Field name="address">
          {(field) => (
            <Field>
              <FieldLabel htmlFor={field.name}>Dirección</FieldLabel>

              <Input
                id={field.name}
                value={field.state.value ?? ""}
                onChange={(e) => field.handleChange(e.target.value)}
              />
            </Field>
          )}
        </form.Field>

        <form.Field name="notes">
          {(field) => (
            <Field>
              <FieldLabel htmlFor={field.name}>Notas</FieldLabel>

              <Textarea
                id={field.name}
                value={field.state.value ?? ""}
                onChange={(e) => field.handleChange(e.target.value)}
                placeholder="Observaciones del proveedor..."
                rows={5}
              />
            </Field>
          )}
        </form.Field>

        <form.Field name="isActive">
          {(field) => (
            <Field className="flex flex-row items-center justify-between rounded-lg border p-3">
              <div>
                <FieldLabel htmlFor={field.name}>Proveedor activo</FieldLabel>
                <FieldDescription id="supplier-status-help">
                  Solo los proveedores activos pueden usarse en borradores y envíos de órdenes.
                </FieldDescription>
              </div>

              <Switch
                id={field.name}
                aria-describedby="supplier-status-help"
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
