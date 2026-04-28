"use client";

import { useStore } from "@tanstack/react-form-nextjs";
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
import type { CreateLotForm, UpdateLotForm } from "@/models/lots/forms";
import { useProductVariantsOptions } from "@/models/product-variants/queries";
import { useProducts } from "@/models/products/queries";
import { useWarehouses } from "@/models/warehouses/queries";

type CreateProps = {
  form: CreateLotForm;
  children: React.ReactNode;
};

type UpdateProps = {
  form: UpdateLotForm;
  children: React.ReactNode;
};

export function CreateLotFormComponent({ form, children }: CreateProps) {
  const { data: products } = useProducts();
  const { data: warehouses } = useWarehouses();

  const productId = useStore(form.store, (s) => s.values.productId);

  const { data: variants } = useProductVariantsOptions({
    variables: { id: productId },
    enabled: !!productId,
  });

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
        <form.Field name="productId">
          {(field) => {
            const hasError = field.state.meta.errors.length > 0;
            return (
              <Field data-invalid={hasError}>
                <FieldLabel>Producto</FieldLabel>
                <Select
                  value={field.state.value ?? ""}
                  onValueChange={(v) => {
                    field.handleChange(v);
                    form.setFieldValue("variantId", "");
                  }}
                >
                  <SelectTrigger onBlur={field.handleBlur}>
                    <SelectValue placeholder="Seleccionar producto" />
                  </SelectTrigger>
                  <SelectContent>
                    {products?.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {hasError && <FieldError errors={field.state.meta.errors} />}
              </Field>
            );
          }}
        </form.Field>

        <form.Field name="variantId">
          {(field) => {
            const hasError = field.state.meta.errors.length > 0;
            return (
              <Field data-invalid={hasError}>
                <FieldLabel>Variante</FieldLabel>
                <Select
                  value={field.state.value ?? ""}
                  onValueChange={field.handleChange}
                  disabled={!productId}
                >
                  <SelectTrigger onBlur={field.handleBlur}>
                    <SelectValue placeholder="Seleccionar variante" />
                  </SelectTrigger>
                  <SelectContent>
                    {variants?.map((v) => (
                      <SelectItem key={v.id} value={v.id}>
                        {v.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {hasError && <FieldError errors={field.state.meta.errors} />}
              </Field>
            );
          }}
        </form.Field>

        <form.Field name="warehouseId">
          {(field) => {
            const hasError = field.state.meta.errors.length > 0;
            return (
              <Field data-invalid={hasError}>
                <FieldLabel>Almacén</FieldLabel>
                <Select
                  value={field.state.value ?? ""}
                  onValueChange={field.handleChange}
                >
                  <SelectTrigger onBlur={field.handleBlur}>
                    <SelectValue placeholder="Seleccionar almacén" />
                  </SelectTrigger>
                  <SelectContent>
                    {warehouses?.map((w) => (
                      <SelectItem key={w.id} value={w.id}>
                        {w.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {hasError && <FieldError errors={field.state.meta.errors} />}
              </Field>
            );
          }}
        </form.Field>

        <form.Field name="lotNumber">
          {(field) => {
            const hasError = field.state.meta.errors.length > 0;
            return (
              <Field data-invalid={hasError}>
                <FieldLabel>Número de lote</FieldLabel>
                <Input
                  value={field.state.value}
                  onChange={(e) => field.handleChange(e.target.value)}
                  onBlur={field.handleBlur}
                  placeholder="Ej: LOT-2024-001"
                />
                {hasError && <FieldError errors={field.state.meta.errors} />}
              </Field>
            );
          }}
        </form.Field>

        <form.Field name="initialQuantity">
          {(field) => {
            const hasError = field.state.meta.errors.length > 0;
            return (
              <Field data-invalid={hasError}>
                <FieldLabel>Cantidad inicial</FieldLabel>
                <Input
                  type="number"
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

        <form.Field name="currentQuantity">
          {(field) => {
            const hasError = field.state.meta.errors.length > 0;
            return (
              <Field data-invalid={hasError}>
                <FieldLabel>Cantidad actual</FieldLabel>
                <Input
                  type="number"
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

        <form.Field name="manufactureDate">
          {(field) => {
            const hasError = field.state.meta.errors.length > 0;
            return (
              <Field data-invalid={hasError}>
                <FieldLabel>Fecha de fabricación</FieldLabel>
                <Input
                  type="date"
                  value={
                    field.state.value
                      ? new Date(field.state.value).toISOString().split("T")[0]
                      : ""
                  }
                  onChange={(e) =>
                    field.handleChange(
                      e.target.value ? new Date(e.target.value) : null
                    )
                  }
                  onBlur={field.handleBlur}
                />
                {hasError && <FieldError errors={field.state.meta.errors} />}
              </Field>
            );
          }}
        </form.Field>

        <form.Field name="expirationDate">
          {(field) => {
            const hasError = field.state.meta.errors.length > 0;
            return (
              <Field data-invalid={hasError}>
                <FieldLabel>Fecha de expiración</FieldLabel>
                <Input
                  type="date"
                  value={
                    field.state.value
                      ? new Date(field.state.value).toISOString().split("T")[0]
                      : ""
                  }
                  onChange={(e) =>
                    field.handleChange(
                      e.target.value ? new Date(e.target.value) : null
                    )
                  }
                  onBlur={field.handleBlur}
                />
                {hasError && <FieldError errors={field.state.meta.errors} />}
              </Field>
            );
          }}
        </form.Field>
      </FieldGroup>

      {children}
    </form>
  );
}

export function UpdateLotFormComponent({ form, children }: UpdateProps) {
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
        <form.Field name="lotNumber">
          {(field) => {
            const hasError = field.state.meta.errors.length > 0;
            return (
              <Field data-invalid={hasError}>
                <FieldLabel>Número de lote</FieldLabel>
                <Input
                  value={field.state.value}
                  onChange={(e) => field.handleChange(e.target.value)}
                  onBlur={field.handleBlur}
                />
                {hasError && <FieldError errors={field.state.meta.errors} />}
              </Field>
            );
          }}
        </form.Field>

        <form.Field name="manufactureDate">
          {(field) => {
            const hasError = field.state.meta.errors.length > 0;
            return (
              <Field data-invalid={hasError}>
                <FieldLabel>Fecha de fabricación</FieldLabel>
                <Input
                  type="date"
                  value={
                    field.state.value
                      ? new Date(field.state.value).toISOString().split("T")[0]
                      : ""
                  }
                  onChange={(e) =>
                    field.handleChange(
                      e.target.value ? new Date(e.target.value) : null
                    )
                  }
                  onBlur={field.handleBlur}
                />
                {hasError && <FieldError errors={field.state.meta.errors} />}
              </Field>
            );
          }}
        </form.Field>

        <form.Field name="expirationDate">
          {(field) => {
            const hasError = field.state.meta.errors.length > 0;
            return (
              <Field data-invalid={hasError}>
                <FieldLabel>Fecha de expiración</FieldLabel>
                <Input
                  type="date"
                  value={
                    field.state.value
                      ? new Date(field.state.value).toISOString().split("T")[0]
                      : ""
                  }
                  onChange={(e) =>
                    field.handleChange(
                      e.target.value ? new Date(e.target.value) : null
                    )
                  }
                  onBlur={field.handleBlur}
                />
                {hasError && <FieldError errors={field.state.meta.errors} />}
              </Field>
            );
          }}
        </form.Field>
      </FieldGroup>

      {children}
    </form>
  );
}
