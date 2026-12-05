"use client";

import { useStore } from "@tanstack/react-form-nextjs";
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
import type { CreateLotForm, UpdateLotForm } from "@/models/lots/forms";
import { useProductVariantsOptions } from "@/models/product-variants/queries";
import { useProducts } from "@/models/products/queries";
import { WarehouseOptionsFeedback } from "@/models/warehouses/components/warehouse-options-feedback";
import { useWarehouses } from "@/models/warehouses/queries";

type CreateProps = {
  form: CreateLotForm;
  fixedPosition?: boolean;
  children: React.ReactNode;
};

type UpdateProps = {
  form: UpdateLotForm;
  readOnly: boolean;
  children: React.ReactNode;
};

export function CreateLotFormComponent({ form, children, fixedPosition = false }: CreateProps) {
  const formId = React.useId();
  const { data: products } = useProducts({ enabled: !fixedPosition });
  const warehouseQuery = useWarehouses({ enabled: !fixedPosition });
  const { data: warehouses } = warehouseQuery;

  const productId = useStore(form.store, (s) => s.values.productId);

  const { data: variants } = useProductVariantsOptions({
    variables: { id: productId },
    enabled: !fixedPosition && Boolean(productId),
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
        {!fixedPosition && (
          <>
            <form.Field name="productId">
              {(field) => {
                const id = `${formId}-${field.name}`;
                const hasError = field.state.meta.errors.length > 0;
                return (
                  <Field data-invalid={hasError}>
                    <FieldLabel htmlFor={id}>Producto</FieldLabel>
                    <Select
                      value={field.state.value ?? ""}
                      onValueChange={(v) => {
                        field.handleChange(v);
                        form.setFieldValue("variantId", "");
                      }}
                    >
                      <SelectTrigger
                        id={id}
                        aria-invalid={hasError}
                        aria-describedby={hasError ? `${id}-error` : undefined}
                        onBlur={field.handleBlur}
                      >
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
                    <FieldError id={`${id}-error`} errors={field.state.meta.errors} />
                  </Field>
                );
              }}
            </form.Field>

            <form.Field name="variantId">
              {(field) => {
                const id = `${formId}-${field.name}`;
                const hasError = field.state.meta.errors.length > 0;
                return (
                  <Field data-invalid={hasError}>
                    <FieldLabel htmlFor={id}>Variante</FieldLabel>
                    <Select
                      value={field.state.value ?? ""}
                      onValueChange={field.handleChange}
                      disabled={!productId}
                    >
                      <SelectTrigger
                        id={id}
                        aria-invalid={hasError}
                        aria-describedby={hasError ? `${id}-error` : undefined}
                        onBlur={field.handleBlur}
                      >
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
                    <FieldError id={`${id}-error`} errors={field.state.meta.errors} />
                  </Field>
                );
              }}
            </form.Field>

            <form.Field name="warehouseId">
              {(field) => {
                const id = `${formId}-${field.name}`;
                const hasError = field.state.meta.errors.length > 0;
                return (
                  <Field data-invalid={hasError}>
                    <FieldLabel htmlFor={id}>Almacén</FieldLabel>
                    <Select
                      disabled={!warehouses?.length}
                      value={field.state.value ?? ""}
                      onValueChange={field.handleChange}
                    >
                      <SelectTrigger
                        id={id}
                        aria-invalid={hasError}
                        aria-describedby={hasError ? `${id}-error` : undefined}
                        onBlur={field.handleBlur}
                      >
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
                    <WarehouseOptionsFeedback query={warehouseQuery} />
                    <FieldError id={`${id}-error`} errors={field.state.meta.errors} />
                  </Field>
                );
              }}
            </form.Field>
          </>
        )}

        <form.Field name="lotNumber">
          {(field) => {
            const id = `${formId}-${field.name}`;
            const hasError = field.state.meta.errors.length > 0;
            return (
              <Field data-invalid={hasError}>
                <FieldLabel htmlFor={id}>Número de lote</FieldLabel>
                <Input
                  id={id}
                  aria-invalid={hasError}
                  aria-describedby={hasError ? `${id}-error` : undefined}
                  value={field.state.value}
                  onChange={(e) => field.handleChange(e.target.value)}
                  onBlur={field.handleBlur}
                  placeholder="Ej: LOT-2024-001"
                />
                <FieldError id={`${id}-error`} errors={field.state.meta.errors} />
              </Field>
            );
          }}
        </form.Field>

        <form.Field name="manufactureDate">
          {(field) => {
            const id = `${formId}-${field.name}`;
            const hasError = field.state.meta.errors.length > 0;
            return (
              <Field data-invalid={hasError}>
                <FieldLabel htmlFor={id}>Fecha de fabricación</FieldLabel>
                <Input
                  id={id}
                  aria-invalid={hasError}
                  aria-describedby={hasError ? `${id}-error` : undefined}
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
                <FieldError id={`${id}-error`} errors={field.state.meta.errors} />
              </Field>
            );
          }}
        </form.Field>

        <form.Field name="expirationDate">
          {(field) => {
            const id = `${formId}-${field.name}`;
            const hasError = field.state.meta.errors.length > 0;
            return (
              <Field data-invalid={hasError}>
                <FieldLabel htmlFor={id}>Fecha de expiración</FieldLabel>
                <Input
                  id={id}
                  aria-invalid={hasError}
                  aria-describedby={hasError ? `${id}-help ${id}-error` : `${id}-help`}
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
                <FieldDescription id={`${id}-help`}>
                  El lote vence al terminar ese día, según la hora de Lima.
                </FieldDescription>
                <FieldError id={`${id}-error`} errors={field.state.meta.errors} />
              </Field>
            );
          }}
        </form.Field>
      </FieldGroup>

      {children}
    </form>
  );
}

export function UpdateLotFormComponent({ form, readOnly, children }: UpdateProps) {
  const formId = React.useId();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!readOnly) void form.handleSubmit();
      }}
      className="flex flex-col gap-4 overflow-y-auto px-4"
    >
      <FieldGroup>
        <form.Field name="lotNumber">
          {(field) => {
            const id = `${formId}-${field.name}`;
            const hasError = field.state.meta.errors.length > 0;
            return (
              <Field data-invalid={hasError}>
                <FieldLabel htmlFor={id}>Número de lote</FieldLabel>
                <Input
                  id={id}
                  aria-invalid={hasError}
                  aria-describedby={hasError ? `${id}-error` : undefined}
                  value={field.state.value}
                  readOnly={readOnly}
                  onChange={(e) => field.handleChange(e.target.value)}
                  onBlur={field.handleBlur}
                />
                <FieldError id={`${id}-error`} errors={field.state.meta.errors} />
              </Field>
            );
          }}
        </form.Field>

        <form.Field name="manufactureDate">
          {(field) => {
            const id = `${formId}-${field.name}`;
            const hasError = field.state.meta.errors.length > 0;
            return (
              <Field data-invalid={hasError}>
                <FieldLabel htmlFor={id}>Fecha de fabricación</FieldLabel>
                <Input
                  id={id}
                  aria-invalid={hasError}
                  aria-describedby={hasError ? `${id}-error` : undefined}
                  type="date"
                  readOnly={readOnly}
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
                <FieldError id={`${id}-error`} errors={field.state.meta.errors} />
              </Field>
            );
          }}
        </form.Field>

        <form.Field name="expirationDate">
          {(field) => {
            const id = `${formId}-${field.name}`;
            const hasError = field.state.meta.errors.length > 0;
            return (
              <Field data-invalid={hasError}>
                <FieldLabel htmlFor={id}>Fecha de expiración</FieldLabel>
                <Input
                  id={id}
                  aria-invalid={hasError}
                  aria-describedby={hasError ? `${id}-help ${id}-error` : `${id}-help`}
                  type="date"
                  readOnly={readOnly}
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
                <FieldDescription id={`${id}-help`}>
                  El lote vence al terminar ese día, según la hora de Lima.
                </FieldDescription>
                <FieldError id={`${id}-error`} errors={field.state.meta.errors} />
              </Field>
            );
          }}
        </form.Field>
      </FieldGroup>

      {children}
    </form>
  );
}
