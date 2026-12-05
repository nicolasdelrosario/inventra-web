"use client";

import * as React from "react";

import { type AssignedTag, TagsSelector } from "@/app/(protected)/dashboard/components/tags-selector";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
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
import { MAX_INVENTORY_QUANTITY } from "@/core/constants";
import { Permission } from "@/lib/rbac/permissions";
import { useRBACContext } from "@/models/auth/components/rbac-context";
import { useCategories } from "@/models/categories/queries";
import { CustomFieldDefinitions } from "@/models/custom-fields/components/custom-field-definitions";
import { ProductCustomFields } from "@/models/custom-fields/components/product-custom-fields";
import { CustomFieldDefinitionsChangedError } from "@/models/custom-fields/definition-conflict";
import { useProductCustomFieldDefinitions } from "@/models/custom-fields/queries";
import { getChangedProductCustomFieldValues, getProductCustomFieldErrors } from "@/models/custom-fields/validation";
import { CatalogPriceField } from "@/models/products/components/catalog-price-field";
import type { ProductForm } from "@/models/products/forms";
import type { ProductFormValues } from "@/models/products/schemas";
import { useUnitsOfMeasure } from "@/models/units-of-measure/queries";

type Props = {
  form: ProductForm;
  children: React.ReactNode;
  submitError?: Error | null;
  assignedTags?: AssignedTag[];
  currentCategoryName?: string | null;
  currentUnitName?: string | null;
  isCreating?: boolean;
  resetKey: string | number;
};

export function ProductForm({
  form, children, resetKey, submitError, assignedTags, currentCategoryName, currentUnitName,
  isCreating = false,
}: Props) {
  const categories = useCategories();
  const units = useUnitsOfMeasure();
  const categoryField = React.useRef<HTMLDivElement>(null);
  const unitField = React.useRef<HTMLDivElement>(null);
  const { data: definitions = [], isSuccess, isError, refetch } = useProductCustomFieldDefinitions();
  const { can } = useRBACContext();
  const formId = React.useId();
  const showSubmitError = submitError && (
    !(submitError instanceof CustomFieldDefinitionsChangedError) || (!isSuccess && !isError)
  );

  function removeCustomFieldValues(ids: string[]) {
    const previous = form.getFieldValue("customFieldValues");
    if (!previous) return;
    const values = { ...previous };
    for (const id of ids) delete values[id];
    form.setFieldValue("customFieldValues", values);
  }

  function unavailableFields(value: ProductFormValues["customFieldValues"]) {
    if (!isSuccess) return [];
    const changes = getChangedProductCustomFieldValues(value, form.options.defaultValues?.customFieldValues);
    return Object.keys(changes).filter((id) => !definitions.some((definition) => definition.id === id));
  }

  const productForm = (
    <form
      noValidate
      onSubmit={async (event) => {
        event.preventDefault();
        event.stopPropagation();
        const element = event.currentTarget;
        await form.handleSubmit();
        element.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
      }}
      className="flex flex-col gap-4"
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
                  placeholder="Nombre"
                />
                {hasError && <FieldError id={`${id}-error`} errors={field.state.meta.errors} />}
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
            const id = `${formId}-${field.name}`;
            return (
              <Field data-invalid={hasError}>
                <FieldLabel htmlFor={id}>SKU</FieldLabel>
                <Input
                  id={id}
                  aria-invalid={hasError || undefined}
                  aria-describedby={hasError ? `${id}-error` : undefined}
                  value={field.state.value ?? ""}
                  onChange={(e) => field.handleChange(e.target.value)}
                  onBlur={field.handleBlur}
                  placeholder="SKU"
                />
                {hasError && <FieldError id={`${id}-error`} errors={field.state.meta.errors} />}
              </Field>
            );
          }}
        </form.Field>

        <form.Field name="barcode">
          {(field) => {
            const hasError = field.state.meta.errors.length > 0;
            const id = `${formId}-${field.name}`;
            return (
              <Field data-invalid={hasError}>
                <FieldLabel htmlFor={id}>Código de barras</FieldLabel>
                <Input
                  id={id}
                  aria-invalid={hasError || undefined}
                  aria-describedby={hasError ? `${id}-error` : undefined}
                  value={field.state.value ?? ""}
                  onChange={(e) => field.handleChange(e.target.value)}
                  onBlur={field.handleBlur}
                  placeholder="Código de barras"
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

        <form.Field name="minStock">
          {(field) => {
            const hasError = field.state.meta.errors.length > 0;
            const id = `${formId}-${field.name}`;
            return (
              <Field data-invalid={hasError}>
                <FieldLabel htmlFor={id}>Stock mínimo</FieldLabel>
                <Input
                  id={id}
                  aria-invalid={hasError || undefined}
                  aria-describedby={hasError ? `${id}-error ${id}-help` : `${id}-help`}
                  type="number"
                  min={0}
                  max={MAX_INVENTORY_QUANTITY}
                  step={1}
                  value={field.state.value}
                  onChange={(e) =>
                    field.handleChange(
                      e.target.value === "" ? 0 : Number(e.target.value)
                    )
                  }
                  onBlur={field.handleBlur}
                />
                <FieldDescription id={`${id}-help`}>
                  Alerta cuando el saldo físico de todas las variantes y almacenes baja de este valor. Usa 0 para desactivarla.
                </FieldDescription>
                {hasError && <FieldError id={`${id}-error`} errors={field.state.meta.errors} />}
              </Field>
            );
          }}
        </form.Field>

        <form.Field name="maxStock">
          {(field) => {
            const hasError = field.state.meta.errors.length > 0;
            const id = `${formId}-${field.name}`;
            return (
              <Field data-invalid={hasError}>
                <FieldLabel htmlFor={id}>Stock máximo</FieldLabel>
                <Input
                  id={id}
                  aria-invalid={hasError || undefined}
                  aria-describedby={hasError ? `${id}-error ${id}-help` : `${id}-help`}
                  type="number"
                  min={0}
                  max={MAX_INVENTORY_QUANTITY}
                  step={1}
                  value={field.state.value}
                  onChange={(e) =>
                    field.handleChange(
                      e.target.value === "" ? 0 : Number(e.target.value)
                    )
                  }
                  onBlur={field.handleBlur}
                />
                <FieldDescription id={`${id}-help`}>
                  Referencia para planificar existencias. Usa 0 para dejarlo sin configurar.
                </FieldDescription>
                {hasError && <FieldError id={`${id}-error`} errors={field.state.meta.errors} />}
              </Field>
            );
          }}
        </form.Field>

        <form.Field name="categoryId">
          {(field) => {
            const hasError = field.state.meta.errors.length > 0;
            const id = `${formId}-category`;
            const current = field.state.value;
            const unavailable = current && !categories.data?.some((category) => category.id === current);
            return (
              <Field ref={categoryField} tabIndex={-1} aria-labelledby={`${id}-label`} data-invalid={hasError}>
                <FieldLabel id={`${id}-label`} htmlFor={id}>Categoría</FieldLabel>
                <Select
                  value={current ?? "none"}
                  disabled={categories.data === undefined || categories.isError}
                  onValueChange={(v) =>
                    field.handleChange(v === "none" ? null : v)
                  }
                >
                  <SelectTrigger id={id} onBlur={field.handleBlur}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Sin categoría</SelectItem>
                    {unavailable && (
                      <SelectItem value={current} disabled>
                        {currentCategoryName ?? "Categoría asignada"}{categories.data && " (no disponible)"}
                      </SelectItem>
                    )}
                    {categories.data?.map((cat) => (
                      <SelectItem key={cat.id} value={cat.id}>
                        {cat.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <ReferenceQueryFeedback query={categories} resource="categorías" field={categoryField} />
                {hasError && <FieldError errors={field.state.meta.errors} />}
              </Field>
            );
          }}
        </form.Field>

        <form.Field name="unitOfMeasureId">
          {(field) => {
            const hasError = field.state.meta.errors.length > 0;
            const id = `${formId}-unit`;
            const current = field.state.value;
            const unavailable = current && !units.data?.some((unit) => unit.id === current);
            return (
              <Field ref={unitField} tabIndex={-1} aria-labelledby={`${id}-label`} data-invalid={hasError}>
                <FieldLabel id={`${id}-label`} htmlFor={id}>Unidad de medida</FieldLabel>
                <Select
                  value={current ?? "none"}
                  disabled={units.data === undefined || units.isError}
                  onValueChange={(v) =>
                    field.handleChange(v === "none" ? null : v)
                  }
                >
                  <SelectTrigger id={id} onBlur={field.handleBlur}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Sin unidad de medida</SelectItem>
                    {unavailable && (
                      <SelectItem value={current} disabled>
                        {currentUnitName ?? "Unidad de medida asignada"}{units.data && " (no disponible)"}
                      </SelectItem>
                    )}
                    {units.data?.map((unit) => (
                      <SelectItem key={unit.id} value={unit.id}>
                        {unit.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <ReferenceQueryFeedback query={units} resource="unidades de medida" field={unitField} />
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
                <FieldLabel htmlFor={`${formId}-tags`}>Etiquetas</FieldLabel>

                <TagsSelector
                  id={`${formId}-tags`}
                  assignedTags={assignedTags}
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
                <FieldLabel htmlFor={`${formId}-${field.name}`}>Tiene variantes</FieldLabel>
                <FieldDescription id={`${formId}-${field.name}-help`}>
                  {field.state.value
                    ? "El producto maneja tallas, colores u otras variantes."
                    : isCreating
                      ? "Se creará una variante Estándar con el SKU y los precios de este producto."
                      : "Si Estándar es la única variante sin opciones, sus valores compartidos se actualizan aquí. Revisa los valores propios en Variantes."}
                </FieldDescription>
              </div>
              <Switch
                id={`${formId}-${field.name}`}
                aria-describedby={`${formId}-${field.name}-help`}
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
                <FieldLabel htmlFor={`${formId}-${field.name}`}>Tiene lotes</FieldLabel>
                <FieldDescription id={`${formId}-${field.name}-help`}>
                  Para desactivar el seguimiento, todos los lotes deben tener saldo cero.
                </FieldDescription>
              </div>
              <Switch
                id={`${formId}-${field.name}`}
                aria-describedby={`${formId}-${field.name}-help`}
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
                <FieldLabel htmlFor={`${formId}-active`}>Producto activo</FieldLabel>
                <FieldDescription id={`${formId}-active-help`}>
                  Al desactivarlo, se retira de las entradas por compra o devolución.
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

        <form.Field
          name="customFieldValues"
          validators={{
            onSubmit: ({ value }) => unavailableFields(value).length
              ? "Quita los valores de los campos retirados para continuar."
              : Object.values(getProductCustomFieldErrors(definitions, value))[0],
          }}
        >
          {(field) => {
            const unavailable = unavailableFields(field.state.value);
            if (!definitions.length && !unavailable.length && !isError) return null;
            return (
              <FieldSet className="min-w-0 border-t pt-3">
                <FieldLegend>Campos personalizados</FieldLegend>
                <div className="grid min-w-0 gap-3">
                  <ProductCustomFields
                    resetKey={resetKey}
                    definitions={definitions}
                    values={field.state.value ?? {}}
                    onChange={(id, value) => field.handleChange((previous) => ({
                      ...previous,
                      [id]: value ?? null,
                    }))}
                    errors={getProductCustomFieldErrors(definitions, field.state.value)}
                  />
                  {isError && (
                    <div className="flex flex-wrap items-center gap-2">
                      <FieldError>No se pudieron cargar los campos personalizados.</FieldError>
                      <Button type="button" variant="outline" size="sm" onClick={() => void refetch()}>
                        Reintentar
                      </Button>
                    </div>
                  )}
                  {unavailable.length > 0 && (
                    <div className="grid gap-2 rounded-lg border p-3">
                      <FieldError>El borrador incluye valores de campos que ya no están disponibles.</FieldError>
                      <Button
                        className="justify-self-start"
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={(event) => {
                          removeCustomFieldValues(unavailable);
                          event.currentTarget.closest("form")?.querySelector<HTMLButtonElement>('button[type="submit"]')?.focus();
                        }}
                      >
                        Quitar valores de campos retirados
                      </Button>
                    </div>
                  )}
                </div>
              </FieldSet>
            );
          }}
        </form.Field>
      </FieldGroup>

      {showSubmitError && <FieldError>{submitError.message}</FieldError>}
      {children}
    </form>
  );

  return (
    <div className="flex min-h-0 flex-col gap-4 overflow-y-auto px-4">
      {can(Permission.MANAGE_CUSTOM_FIELDS) && (
        <CustomFieldDefinitions onRemove={(id) => removeCustomFieldValues([id])} />
      )}
      {productForm}
    </div>
  );
}

function ReferenceQueryFeedback({
  query, resource, field,
}: {
  query: { data: unknown; isError: boolean; isFetching: boolean; refetch: () => Promise<unknown> };
  resource: "categorías" | "unidades de medida";
  field: React.RefObject<HTMLDivElement | null>;
}) {
  if (query.isError && !query.isFetching) {
    return (
      <div className="space-y-2">
        <FieldError>No se pudieron cargar las {resource}.</FieldError>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => {
            field.current?.focus();
            void query.refetch();
          }}
        >
          Reintentar carga de {resource}
        </Button>
      </div>
    );
  }
  if (query.data !== undefined && !query.isError) return null;

  return (
    <p role="status" className="text-sm text-muted-foreground">
      Cargando {resource}…
    </p>
  );
}
