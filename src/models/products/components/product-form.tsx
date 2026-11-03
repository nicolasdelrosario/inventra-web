"use client";

import * as React from "react";

import { TagsSelector } from "@/app/(protected)/dashboard/components/tags-selector";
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
import { useRBACContext } from "@/models/auth/components/rbac-context";
import { useCategories } from "@/models/categories/queries";
import { CustomFieldDefinitions } from "@/models/custom-fields/components/custom-field-definitions";
import { ProductCustomFields } from "@/models/custom-fields/components/product-custom-fields";
import { useProductCustomFieldDefinitions } from "@/models/custom-fields/queries";
import { validateCustomFieldValue } from "@/models/custom-fields/validation";
import type { ProductForm } from "@/models/products/forms";
import { useUnitsOfMeasure } from "@/models/units-of-measure/queries";

type Props = {
  form: ProductForm;
  children: React.ReactNode;
  resetKey: string | number;
};

export function ProductForm({ form, children, resetKey }: Props) {
  const { data: categories } = useCategories();
  const { data: units } = useUnitsOfMeasure();
  const { data: definitions = [] } = useProductCustomFieldDefinitions();
  const { session } = useRBACContext();
  const customValues = (form.getFieldValue("customFieldValues") ?? {}) as Record<string, string | number | boolean | null>;
  const setCustomValues = form.setFieldValue as unknown as (name: string, value: Record<string, string | number | boolean | null>) => void;
  const customValueErrors = Object.fromEntries(definitions.flatMap((field) => {
    const value = customValues[field.id];
    if (value === undefined || value === null || validateCustomFieldValue(field.fieldType, value).success) return [];
    return [[field.id, `Ingresa un valor válido de tipo ${field.fieldType}`]];
  }));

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
        <ProductCustomFields
          resetKey={resetKey}
          definitions={definitions.map((field) => ({ id: field.id, name: field.name, type: field.fieldType as "text" | "number" | "date" | "boolean" }))}
          values={Object.fromEntries(Object.entries(customValues).map(([id, value]) => [id, value ?? undefined]))}
          onChange={(id, value) => setCustomValues("customFieldValues", { ...customValues, [id]: value ?? null })}
          errors={customValueErrors}
        />
        {session?.role && ["admin", "super_admin"].includes(session.role) && <CustomFieldDefinitions />}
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
                  placeholder="Nombre"
                />
                {hasError && <FieldError errors={field.state.meta.errors} />}
              </Field>
            );
          }}
        </form.Field>

        <form.Field name="description">
          {(field) => {
            const hasError = field.state.meta.errors.length > 0;
            return (
              <Field data-invalid={hasError}>
                <FieldLabel>Descripción</FieldLabel>
                <Input
                  value={field.state.value ?? ""}
                  onChange={(e) => field.handleChange(e.target.value)}
                  onBlur={field.handleBlur}
                  placeholder="Descripción"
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
                  value={field.state.value ?? ""}
                  onChange={(e) => field.handleChange(e.target.value)}
                  onBlur={field.handleBlur}
                  placeholder="SKU"
                />
                {hasError && <FieldError errors={field.state.meta.errors} />}
              </Field>
            );
          }}
        </form.Field>

        <form.Field name="barcode">
          {(field) => {
            const hasError = field.state.meta.errors.length > 0;
            return (
              <Field data-invalid={hasError}>
                <FieldLabel>Código de barras</FieldLabel>
                <Input
                  value={field.state.value ?? ""}
                  onChange={(e) => field.handleChange(e.target.value)}
                  onBlur={field.handleBlur}
                  placeholder="Código de barras"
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

        <form.Field name="minStock">
          {(field) => {
            const hasError = field.state.meta.errors.length > 0;
            return (
              <Field data-invalid={hasError}>
                <FieldLabel>Stock mínimo</FieldLabel>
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

        <form.Field name="maxStock">
          {(field) => {
            const hasError = field.state.meta.errors.length > 0;
            return (
              <Field data-invalid={hasError}>
                <FieldLabel>Stock máximo</FieldLabel>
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

        <form.Field name="categoryId">
          {(field) => {
            const hasError = field.state.meta.errors.length > 0;
            return (
              <Field data-invalid={hasError}>
                <FieldLabel>Categoría</FieldLabel>
                <Select
                  value={field.state.value ?? "none"}
                  onValueChange={(v) =>
                    field.handleChange(v === "none" ? null : v)
                  }
                >
                  <SelectTrigger onBlur={field.handleBlur}>
                    <SelectValue placeholder="Sin categoría" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Sin categoría</SelectItem>
                    {categories?.map((cat) => (
                      <SelectItem key={cat.id} value={cat.id}>
                        {cat.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {hasError && <FieldError errors={field.state.meta.errors} />}
              </Field>
            );
          }}
        </form.Field>

        <form.Field name="unitOfMeasureId">
          {(field) => {
            const hasError = field.state.meta.errors.length > 0;
            return (
              <Field data-invalid={hasError}>
                <FieldLabel>Unidad de medida</FieldLabel>
                <Select
                  value={field.state.value ?? "none"}
                  onValueChange={(v) =>
                    field.handleChange(v === "none" ? null : v)
                  }
                >
                  <SelectTrigger onBlur={field.handleBlur}>
                    <SelectValue placeholder="Sin unidad de medida" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Sin unidad de medida</SelectItem>
                    {units?.map((unit) => (
                      <SelectItem key={unit.id} value={unit.id}>
                        {unit.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {hasError && <FieldError errors={field.state.meta.errors} />}
              </Field>
            );
          }}
        </form.Field>

        <form.Field name="tagIds">
          {(field) => {
            const hasError = field.state.meta.errors.length > 0;

            return (
              <Field data-invalid={hasError}>
                <FieldLabel>Etiquetas</FieldLabel>

                <TagsSelector
                  value={field.state.value ?? []}
                  onChange={field.handleChange}
                />

                {hasError && <FieldError errors={field.state.meta.errors} />}
              </Field>
            );
          }}
        </form.Field>

        <form.Field name="hasVariants">
          {(field) => (
            <Field className="flex flex-row items-center justify-between rounded-lg border p-3">
              <div className="space-y-0.5">
                <FieldLabel>Tiene variantes</FieldLabel>
                <FieldDescription>
                  El producto maneja tallas, colores u otras variantes
                </FieldDescription>
              </div>
              <Switch
                checked={field.state.value}
                onCheckedChange={field.handleChange}
              />
            </Field>
          )}
        </form.Field>

        <form.Field name="hasLots">
          {(field) => (
            <Field className="flex flex-row items-center justify-between rounded-lg border p-3">
              <div className="space-y-0.5">
                <FieldLabel>Tiene lotes</FieldLabel>
                <FieldDescription>
                  El producto se gestiona por lotes o fechas de vencimiento
                </FieldDescription>
              </div>
              <Switch
                checked={field.state.value}
                onCheckedChange={field.handleChange}
              />
            </Field>
          )}
        </form.Field>

        <form.Field name="isActive">
          {(field) => (
            <Field className="flex flex-row items-center justify-between rounded-lg border p-3">
              <div className="space-y-0.5">
                <FieldLabel>Producto activo</FieldLabel>
                <FieldDescription>
                  Los productos inactivos no aparecen en el inventario
                </FieldDescription>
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
