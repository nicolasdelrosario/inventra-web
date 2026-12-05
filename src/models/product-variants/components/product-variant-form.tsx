"use client";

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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useProductOptions } from "@/models/product-options/queries";
import type { ProductVariantForm } from "@/models/product-variants/forms";
import { CatalogPriceField } from "@/models/products/components/catalog-price-field";

type Props = {
  form: ProductVariantForm;
  productId: string;
  children: (optionsUnavailable: boolean) => React.ReactNode;
  submitError?: string;
};

export function ProductVariantForm({ form, productId, children, submitError }: Props) {
  const optionsQuery = useProductOptions({
    variables: { id: productId },
  });
  const options = optionsQuery.data ?? [];
  const optionsUnavailable = optionsQuery.data === undefined || optionsQuery.isError;
  const optionsSection = React.useRef<HTMLDivElement>(null);

  const formId = React.useId();

  return (
    <form
      noValidate
      onSubmit={async (event) => {
        event.preventDefault();
        event.stopPropagation();
        if (optionsUnavailable) return;
        const element = event.currentTarget;
        await form.handleSubmit();
        element.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
      }}
      className="flex flex-col gap-4 overflow-y-auto px-4"
    >
      <FieldGroup>
        <form.Field name="name">
          {(field) => {
            const hasError = field.state.meta.errors.length > 0;
            const id = `${formId}-${field.name}`;
            return (
              <Field data-invalid={hasError}>
                <FieldLabel htmlFor={id}>Nombre</FieldLabel>
                <Input
                  id={id}
                  aria-invalid={hasError || undefined}
                  aria-describedby={hasError ? `${id}-error` : undefined}
                  value={field.state.value}
                  onChange={(e) => field.handleChange(e.target.value)}
                  onBlur={field.handleBlur}
                  placeholder="Ej: Talla S - Rojo"
                />
                {hasError && <FieldError id={`${id}-error`} errors={field.state.meta.errors} />}
              </Field>
            );
          }}
        </form.Field>

        <form.Field name="sku">
          {(field) => {
            const hasError = field.state.meta.errors.length > 0;
            const id = `${formId}-${field.name}`;
            return (
              <Field data-invalid={hasError}>
                <FieldLabel htmlFor={id}>SKU</FieldLabel>
                <Input
                  id={id}
                  aria-invalid={hasError || undefined}
                  aria-describedby={hasError ? `${id}-error` : undefined}
                  value={field.state.value}
                  onChange={(e) => field.handleChange(e.target.value)}
                  onBlur={field.handleBlur}
                  placeholder="SKU-001"
                />
                {hasError && <FieldError id={`${id}-error`} errors={field.state.meta.errors} />}
              </Field>
            );
          }}
        </form.Field>

        <form.Field name="costPrice">
          {(field) => (
            <CatalogPriceField
              label="Precio de costo"
              value={field.state.value}
              onChange={field.handleChange}
              onBlur={field.handleBlur}
              errors={field.state.meta.errors}
            />
          )}
        </form.Field>

        <form.Field name="salePrice">
          {(field) => (
            <CatalogPriceField
              label="Precio de venta"
              value={field.state.value}
              onChange={field.handleChange}
              onBlur={field.handleBlur}
              errors={field.state.meta.errors}
            />
          )}
        </form.Field>

        <div
          ref={optionsSection}
          role="group"
          aria-label="Opciones de la variante"
          tabIndex={-1}
          className="grid gap-4 empty:hidden"
        >
          {optionsUnavailable && (optionsQuery.isFetching || !optionsQuery.isError) && (
            <p role="status" className="text-sm text-muted-foreground">
              Cargando opciones…
            </p>
          )}
          {optionsQuery.isError && !optionsQuery.isFetching && (
            <div className="space-y-2">
              <FieldError>No se pudieron cargar las opciones de la variante.</FieldError>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  optionsSection.current?.focus();
                  void optionsQuery.refetch();
                }}
              >
                Reintentar carga de opciones
              </Button>
            </div>
          )}
          {options.length > 0 && (
            <form.Field name="optionValueIds">
              {(field) => {
                const selectedIds = field.state.value;

                const handleOptionChange = (
                  optionValueIds: string[],
                  selectedValueId: string
                ) => {
                  const otherSelected = selectedIds.filter(
                    (id) => !optionValueIds.includes(id)
                  );
                  field.handleChange([...otherSelected, selectedValueId]);
                };

                return (
                  <>
                    {options.map((option) => {
                      const label = option.name || "Opción sin nombre";
                      const triggerId = `${formId}-option-${option.id}`;
                      const optionValueIds = option.values.map((v) => v.id);
                      const currentSelected =
                        selectedIds.find((id) => optionValueIds.includes(id)) ??
                        "";

                      return (
                        <Field key={option.id}>
                          <FieldLabel htmlFor={triggerId}>{label}</FieldLabel>
                          <Select
                            value={currentSelected}
                            onValueChange={(v) =>
                              handleOptionChange(optionValueIds, v)
                            }
                          >
                            <SelectTrigger id={triggerId}>
                              <SelectValue
                                placeholder={`Selecciona ${label.toLowerCase()}`}
                              />
                            </SelectTrigger>
                            <SelectContent>
                              {option.values.map((v) => (
                                <SelectItem key={v.id} value={v.id}>
                                  {v.value || "Valor vacío"}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </Field>
                      );
                    })}
                  </>
                );
              }}
            </form.Field>
          )}
        </div>

        <form.Field name="isActive">
          {(field) => (
            <Field className="flex flex-row items-center justify-between rounded-lg border p-3">
              <div className="space-y-0.5">
                <FieldLabel htmlFor={`${formId}-active`}>Variante activa</FieldLabel>
                <FieldDescription id={`${formId}-active-help`}>
                  Al desactivarla, se retira de las entradas por compra o devolución.
                  Podrás consultar, ajustar y retirar el saldo.
                </FieldDescription>
              </div>
              <Switch
                id={`${formId}-active`}
                aria-describedby={`${formId}-active-help`}
                checked={field.state.value}
                onCheckedChange={field.handleChange}
              />
            </Field>
          )}
        </form.Field>
      </FieldGroup>

      {submitError && <FieldError>{submitError}</FieldError>}
      {children(optionsUnavailable)}
    </form>
  );
}
