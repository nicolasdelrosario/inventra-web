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
  attachments?: React.ReactNode;
};

export function SupplierForm({ form, children, attachments }: Props) {
  const formId = React.useId();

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
      <FieldGroup className="min-h-0 flex-1 overflow-y-auto px-4 pt-1 pb-4">
        <form.Field name="name">
          {(field) => {
            const hasError = field.state.meta.errors.length > 0;
            const id = `${formId}-${field.name}`;

            return (
              <Field data-invalid={hasError}>
                <FieldLabel htmlFor={id}>Nombre</FieldLabel>

                <Input
                  id={id}
                  required
                  aria-invalid={hasError || undefined}
                  aria-describedby={hasError ? `${id}-error` : undefined}
                  value={field.state.value}
                  onChange={(e) => field.handleChange(e.target.value)}
                  onBlur={field.handleBlur}
                />

                {hasError && <FieldError id={`${id}-error`} errors={field.state.meta.errors} />}
              </Field>
            );
          }}
        </form.Field>

        <form.Field name="contact">
          {(field) => (
            <Field>
              <FieldLabel htmlFor={`${formId}-${field.name}`}>Contacto</FieldLabel>

              <Input
                id={`${formId}-${field.name}`}
                value={field.state.value ?? ""}
                onChange={(e) => field.handleChange(e.target.value || null)}
              />
            </Field>
          )}
        </form.Field>

        <form.Field name="ruc">
          {(field) => {
            const hasError = field.state.meta.errors.length > 0;
            const id = `${formId}-${field.name}`;

            return (
              <Field data-invalid={hasError}>
                <FieldLabel htmlFor={id}>RUC</FieldLabel>

                <Input
                  id={id}
                  inputMode="numeric"
                  aria-invalid={hasError || undefined}
                  aria-describedby={hasError ? `${id}-error` : undefined}
                  value={field.state.value ?? ""}
                  onChange={(e) => field.handleChange(e.target.value || null)}
                  onBlur={field.handleBlur}
                />

                {hasError && <FieldError id={`${id}-error`} errors={field.state.meta.errors} />}
              </Field>
            );
          }}
        </form.Field>

        <form.Field name="email">
          {(field) => {
            const hasError = field.state.meta.errors.length > 0;
            const id = `${formId}-${field.name}`;

            return (
              <Field data-invalid={hasError}>
                <FieldLabel htmlFor={id}>Correo electrónico</FieldLabel>
                <Input
                  id={id}
                  type="email"
                  aria-invalid={hasError || undefined}
                  aria-describedby={hasError ? `${id}-error` : undefined}
                  value={field.state.value ?? ""}
                  onChange={(e) => field.handleChange(e.target.value || null)}
                  onBlur={field.handleBlur}
                />
                {hasError && <FieldError id={`${id}-error`} errors={field.state.meta.errors} />}
              </Field>
            );
          }}
        </form.Field>

        <form.Field name="phone">
          {(field) => {
            const hasError = field.state.meta.errors.length > 0;
            const id = `${formId}-${field.name}`;

            return (
              <Field data-invalid={hasError}>
                <FieldLabel htmlFor={id}>Teléfono</FieldLabel>
                <Input
                  id={id}
                  type="tel"
                  aria-invalid={hasError || undefined}
                  aria-describedby={hasError ? `${id}-error` : undefined}
                  value={field.state.value ?? ""}
                  onChange={(e) => field.handleChange(e.target.value || null)}
                  onBlur={field.handleBlur}
                />
                {hasError && <FieldError id={`${id}-error`} errors={field.state.meta.errors} />}
              </Field>
            );
          }}
        </form.Field>

        <form.Field name="address">
          {(field) => (
            <Field>
              <FieldLabel htmlFor={`${formId}-${field.name}`}>Dirección</FieldLabel>

              <Input
                id={`${formId}-${field.name}`}
                value={field.state.value ?? ""}
                onChange={(e) => field.handleChange(e.target.value)}
              />
            </Field>
          )}
        </form.Field>

        <form.Field name="notes">
          {(field) => (
            <Field>
              <FieldLabel htmlFor={`${formId}-${field.name}`}>Notas</FieldLabel>

              <Textarea
                id={`${formId}-${field.name}`}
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
                <FieldLabel htmlFor={`${formId}-${field.name}`}>Proveedor activo</FieldLabel>
                <FieldDescription id={`${formId}-status-help`}>
                  Al desactivarlo, se conservan sus vínculos e historial. Las nuevas asignaciones a productos y las órdenes en borrador requieren un proveedor activo.
                </FieldDescription>
              </div>

              <Switch
                id={`${formId}-${field.name}`}
                aria-describedby={`${formId}-status-help`}
                checked={field.state.value}
                onCheckedChange={field.handleChange}
              />
            </Field>
          )}
        </form.Field>
        {attachments}
      </FieldGroup>

      {children}
    </form>
  );
}
