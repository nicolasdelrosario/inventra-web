"use client";

import { Plus, X } from "lucide-react";
import * as React from "react";

import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { ProductOptionForm } from "@/models/product-options/forms";

type Props = {
  form: ProductOptionForm;
  children: React.ReactNode;
  submitError?: string;
};

export function ProductOptionForm({ form, children, submitError }: Props) {
  const [valueInput, setValueInput] = React.useState("");
  const inputRef = React.useRef<HTMLInputElement>(null);
  const formId = React.useId();
  const nameId = `${formId}-name`;
  const valueId = `${formId}-value`;

  const addValue = () => {
    const value = valueInput.trim();
    if (!value) return;
    const values = form.getFieldValue("values");
    if (!values.includes(value)) form.setFieldValue("values", [...values, value]);
    setValueInput("");
  };

  return (
    <form
      noValidate
      onSubmit={async (event) => {
        event.preventDefault();
        event.stopPropagation();
        const element = event.currentTarget;
        addValue();
        await form.handleSubmit();
        element.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
      }}
      className="flex flex-col gap-4 overflow-y-auto px-4"
    >
      <FieldGroup>
        <form.Field name="name">
          {(field) => {
            const hasError = field.state.meta.errors.length > 0;
            return (
              <Field data-invalid={hasError}>
                <FieldLabel htmlFor={nameId}>Nombre de la opción</FieldLabel>
                <Input
                  id={nameId}
                  aria-invalid={hasError || undefined}
                  aria-describedby={hasError ? `${nameId}-error` : undefined}
                  value={field.state.value ?? ""}
                  onChange={(e) => field.handleChange(e.target.value)}
                  onBlur={field.handleBlur}
                  placeholder="Ej: Talla, Color"
                />
                {hasError && <FieldError id={`${nameId}-error`} errors={field.state.meta.errors} />}
              </Field>
            );
          }}
        </form.Field>

        <form.Field name="values">
          {(field) => {
            const hasError = field.state.meta.errors.length > 0;
            const values = field.state.value ?? [];

            const deleteValue = (value: string) => {
              field.handleChange(values.filter((saved) => saved !== value));
              inputRef.current?.focus();
            };

            return (
              <Field data-invalid={hasError}>
                <FieldLabel htmlFor={valueId}>Nuevo valor</FieldLabel>
                <FieldDescription id={`${valueId}-help`}>
                  Pulsa Enter para agregarlo. También se incluirá al guardar.
                </FieldDescription>
                <div className="flex items-center gap-2">
                  <Input
                    ref={inputRef}
                    id={valueId}
                    aria-invalid={hasError || undefined}
                    aria-describedby={hasError ? `${valueId}-help ${valueId}-error` : `${valueId}-help`}
                    value={valueInput}
                    onChange={(event) => setValueInput(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
                      event.preventDefault();
                      addValue();
                    }}
                    placeholder="Ej: S, Rojo"
                    className="h-9 min-w-0"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label="Agregar valor"
                    disabled={!valueInput.trim()}
                    onClick={() => {
                      addValue();
                      inputRef.current?.focus();
                    }}
                  >
                    <Plus />
                  </Button>
                </div>
                {hasError && <FieldError id={`${valueId}-error`} errors={field.state.meta.errors} />}
                {values.length > 0 && (
                  <ul aria-label="Valores agregados" className="flex min-w-0 flex-wrap gap-1.5">
                    {values.map((value) => (
                      <li
                        key={value}
                        className="flex min-w-0 max-w-full items-center gap-1 rounded-lg border bg-muted py-0.5 pr-0.5 pl-2 text-xs"
                      >
                        <span className="min-w-0 wrap-anywhere">{value || "Valor vacío"}</span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          aria-label={`Quitar ${value || "valor vacío"}`}
                          className="shrink-0"
                          onClick={() => deleteValue(value)}
                        >
                          <X />
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}
              </Field>
            );
          }}
        </form.Field>
      </FieldGroup>

      {submitError && <FieldError className="wrap-anywhere">{submitError}</FieldError>}
      {children}
    </form>
  );
}
