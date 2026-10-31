"use client";

import * as React from "react";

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
import { Switch } from "@/components/ui/switch";
import { useProductOptions } from "@/models/product-options/queries";
import type { ProductVariantForm } from "@/models/product-variants/forms";

type Props = {
  form: ProductVariantForm;
  productId: string;
  children: React.ReactNode;
};

export function ProductVariantForm({ form, productId, children }: Props) {
  const { data } = useProductOptions({
    variables: { id: productId },
  });
  const options = data ?? [];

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
                <FieldLabel>Nombre</FieldLabel>
                <Input
                  value={field.state.value}
                  onChange={(e) => field.handleChange(e.target.value)}
                  onBlur={field.handleBlur}
                  placeholder="Ej: Talla S - Rojo"
                />
                {hasError && <FieldError errors={field.state.meta.errors} />}
              </Field>
            );
          }}
        </form.Field>

        <form.Field name="sku">
          {(field) => {
            const hasError = field.state.meta.errors.length > 0;
            return (
              <Field data-invalid={hasError}>
                <FieldLabel>SKU</FieldLabel>
                <Input
                  value={field.state.value}
                  onChange={(e) => field.handleChange(e.target.value)}
                  onBlur={field.handleBlur}
                  placeholder="SKU-001"
                />
                {hasError && <FieldError errors={field.state.meta.errors} />}
              </Field>
            );
          }}
        </form.Field>

        <form.Field name="costPriceCents">
          {(field) => {
            const hasError = field.state.meta.errors.length > 0;
            return (
              <Field data-invalid={hasError}>
                <FieldLabel>Precio de costo</FieldLabel>
                <Input
                  type="number"
                  step="0.01"
                  value={field.state.value}
                  onChange={(e) =>
                    field.handleChange(
                      e.target.value === "" ? 0 : Number(e.target.value)
                    )
                  }
                  onBlur={field.handleBlur}
                />
                {hasError && <FieldError errors={field.state.meta.errors} />}
              </Field>
            );
          }}
        </form.Field>

        <form.Field name="salePriceCents">
          {(field) => {
            const hasError = field.state.meta.errors.length > 0;
            return (
              <Field data-invalid={hasError}>
                <FieldLabel>Precio de venta</FieldLabel>
                <Input
                  type="number"
                  step="0.01"
                  value={field.state.value}
                  onChange={(e) =>
                    field.handleChange(
                      e.target.value === "" ? 0 : Number(e.target.value)
                    )
                  }
                  onBlur={field.handleBlur}
                />
                {hasError && <FieldError errors={field.state.meta.errors} />}
              </Field>
            );
          }}
        </form.Field>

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
                    const optionValueIds = option.values.map((v) => v.id);
                    const currentSelected =
                      selectedIds.find((id) => optionValueIds.includes(id)) ??
                      "";

                    return (
                      <Field key={option.id}>
                        <FieldLabel>{option.name}</FieldLabel>
                        <Select
                          value={currentSelected}
                          onValueChange={(v) =>
                            handleOptionChange(optionValueIds, v)
                          }
                        >
                          <SelectTrigger>
                            <SelectValue
                              placeholder={`Selecciona ${option.name.toLowerCase()}`}
                            />
                          </SelectTrigger>
                          <SelectContent>
                            {option.values.map((v) => (
                              <SelectItem key={v.id} value={v.id}>
                                {v.value}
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

        <form.Field name="isActive">
          {(field) => (
            <Field className="flex flex-row items-center justify-between rounded-lg border p-3">
              <div className="space-y-0.5">
                <FieldLabel>Variante activa</FieldLabel>
              </div>
              <Switch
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
