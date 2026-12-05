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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { colorOptions } from "@/lib/colors";
import type { TagForm } from "@/models/tags/forms";

type Props = {
  form: TagForm;
  children: React.ReactNode;
};

export function TagForm({ form, children }: Props) {
  const formId = React.useId();
  const nameId = `${formId}-name`;
  const colorId = `${formId}-color`;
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
        <form.Field name="name">
          {(field) => {
            const hasError = field.state.meta.errors.length > 0;

            return (
              <Field data-invalid={hasError}>
                <FieldLabel htmlFor={nameId}>Nombre</FieldLabel>

                <Input
                  id={nameId}
                  required
                  aria-invalid={hasError || undefined}
                  aria-describedby={hasError ? `${nameId}-error` : undefined}
                  value={field.state.value}
                  onChange={(e) => field.handleChange(e.target.value)}
                  onBlur={field.handleBlur}
                />

                {hasError && <FieldError id={`${nameId}-error`} errors={field.state.meta.errors} />}
              </Field>
            );
          }}
        </form.Field>

        <form.Field name="color">
          {(field) => {
            const inPalette = colorOptions.some(({ value }) => value === field.state.value);
            const hasError = field.state.meta.errors.length > 0;
            return (
              <Field data-invalid={hasError}>
                <FieldLabel htmlFor={colorId}>Color</FieldLabel>

                <Select value={inPalette ? field.state.value : ""} onValueChange={field.handleChange}>
                  <SelectTrigger
                    id={colorId}
                    aria-invalid={hasError || undefined}
                    aria-describedby={hasError ? `${colorId}-error` : undefined}
                  >
                    <SelectValue placeholder="Color anterior" />
                  </SelectTrigger>

                  <SelectContent>
                    {colorOptions.map((c) => (
                      <SelectItem key={c.value} value={c.value}>
                        <span aria-hidden="true" className={`size-3 rounded-full ${c.class}`} />
                        {c.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {hasError && <FieldError id={`${colorId}-error`} errors={field.state.meta.errors} />}
              </Field>
            );
          }}
        </form.Field>

        <form.Field name="isActive">
          {(field) => (
            <Field className="flex flex-row items-start justify-between gap-3 rounded-lg border p-3">
              <div>
                <FieldLabel htmlFor={activeId}>Etiqueta activa</FieldLabel>
                <FieldDescription id={`${activeId}-help`}>
                  Al desactivarla, se conserva donde está asignada y deja de ofrecerse para nuevas asignaciones.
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
