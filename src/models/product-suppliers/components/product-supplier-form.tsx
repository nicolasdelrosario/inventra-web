"use client";

import { useId } from "react";

import {
  Field,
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
import type { ProductSupplierForm } from "@/models/product-suppliers/forms";
import { CatalogPriceField } from "@/models/products/components/catalog-price-field";

type Props = {
  form: ProductSupplierForm;
  children: React.ReactNode;
  supplierOptions?: { id: string; name: string }[];
  supplierStatus?: React.ReactNode;
  onSupplierChange?: () => void;
};

export function ProductSupplierForm({
  form,
  children,
  supplierOptions,
  supplierStatus,
  onSupplierChange,
}: Props) {
  const formId = useId();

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
        {supplierOptions && (
          <form.Field name="supplierId">
            {(field) => {
              const hasError = field.state.meta.errors.length > 0;
              const id = `${formId}-${field.name}`;
              return (
                <Field data-invalid={hasError}>
                  <FieldLabel htmlFor={id}>Proveedor</FieldLabel>
                  <Select
                    required
                    value={supplierOptions.some(({ id }) => id === field.state.value) ? field.state.value : ""}
                    disabled={supplierOptions.length === 0}
                    onValueChange={(value) => {
                      field.handleChange(value);
                      onSupplierChange?.();
                    }}
                  >
                    <SelectTrigger
                      id={id}
                      aria-invalid={hasError || undefined}
                      aria-describedby={hasError ? `${id}-error` : undefined}
                      onBlur={field.handleBlur}
                    >
                      <SelectValue placeholder="Selecciona un proveedor" />
                    </SelectTrigger>
                    <SelectContent>
                      {supplierOptions.map((s) => (
                        <SelectItem key={s.id} value={s.id}>
                          {s.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {supplierStatus}
                  {hasError && <FieldError id={`${id}-error`} errors={field.state.meta.errors} />}
                </Field>
              );
            }}
          </form.Field>
        )}

        <form.Field name="supplierSku">
          {(field) => (
            <Field>
              <FieldLabel htmlFor={`${formId}-${field.name}`}>SKU del proveedor</FieldLabel>
              <Input
                id={`${formId}-${field.name}`}
                value={field.state.value ?? ""}
                onChange={(event) => field.handleChange(event.target.value || null)}
                onBlur={field.handleBlur}
              />
            </Field>
          )}
        </form.Field>

        <form.Field name="leadTimeDays">
          {(field) => {
            const hasError = field.state.meta.errors.length > 0;
            const id = `${formId}-${field.name}`;
            return (
              <Field data-invalid={hasError}>
                <FieldLabel htmlFor={id}>Tiempo de entrega (días)</FieldLabel>
                <Input
                  id={id}
                  inputMode="numeric"
                  value={field.state.value}
                  onChange={(event) => field.handleChange(event.target.value)}
                  onBlur={field.handleBlur}
                  aria-invalid={hasError || undefined}
                  aria-describedby={hasError ? `${id}-error` : undefined}
                />
                {hasError && <FieldError id={`${id}-error`} errors={field.state.meta.errors} />}
              </Field>
            );
          }}
        </form.Field>

        <form.Field name="lastPrice">
          {(field) => (
            <CatalogPriceField
              label="Último precio"
              value={field.state.value}
              onChange={field.handleChange}
              onBlur={field.handleBlur}
              errors={field.state.meta.errors}
            />
          )}
        </form.Field>
      </FieldGroup>

      {children}
    </form>
  );
}
