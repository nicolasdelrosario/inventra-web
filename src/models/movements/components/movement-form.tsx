"use client";

import { useStore } from "@tanstack/react-form-nextjs";
import { Plus, Trash2 } from "lucide-react";
import * as React from "react";

import { Button } from "@/components/ui/button";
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
import { Separator } from "@/components/ui/separator";
import {
  MOVEMENT_REASON_LABEL,
  MOVEMENT_TYPE_DEFAULT_REASON,
  MOVEMENT_TYPE_LABEL,
  MOVEMENT_TYPE_REASONS,
  MovementReason,
  MovementType,
} from "@/core/constants";
import type { MovementForm } from "@/models/movements/forms";
import { useProductVariantsOptions } from "@/models/product-variants/queries";
import { useProducts } from "@/models/products/queries";
import { useWarehouses } from "@/models/warehouses/queries";

type Props = {
  form: MovementForm;
  children: React.ReactNode;
};

type MovementItemProps = {
  form: MovementForm;
  index: number;
  products: { id: string; name: string }[];
  type: MovementType;
  showRemove: boolean;
  onRemove: () => void;
};

function MovementItem({
  form,
  index,
  products,
  type,
  showRemove,
  onRemove,
}: MovementItemProps) {
  const productId = useStore(
    form.store,
    (s) => s.values.items[index]?.productId
  );

  const {
    data: variants,
    isPending: isLoadingVariants,
    isError: hasVariantLoadError,
    refetch: refetchVariants,
  } = useProductVariantsOptions({
    variables: { id: productId ?? "" },
    enabled: !!productId,
  });

  return (
    <div className="flex flex-col gap-2 rounded-md border p-3">
      <div className="flex items-center justify-between">
        <span className="text-xs text-muted-foreground">Ítem {index + 1}</span>

        {showRemove && (
          <Button type="button" size="icon" variant="ghost" onClick={onRemove}>
            <Trash2 className="size-4" />
          </Button>
        )}
      </div>

      <form.Field name={`items[${index}].productId`}>
        {(field) => (
          <Field>
            <FieldLabel>Producto</FieldLabel>

            <Select
              value={field.state.value}
              onValueChange={(value) => {
                field.handleChange(value);
                form.setFieldValue(`items[${index}].variantId`, "");
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="Seleccionar producto" />
              </SelectTrigger>

              <SelectContent>
                {products.map((product) => (
                  <SelectItem key={product.id} value={product.id}>
                    {product.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <FieldError errors={field.state.meta.errors} />
          </Field>
        )}
      </form.Field>

      <form.Field name={`items[${index}].variantId`}>
        {(field) => (
          <Field>
            <FieldLabel>Variante</FieldLabel>

            <Select
              value={field.state.value}
              onValueChange={field.handleChange}
              disabled={!productId}
            >
              <SelectTrigger>
                <SelectValue placeholder="Seleccionar variante" />
              </SelectTrigger>

              <SelectContent>
                {variants?.map((variant) => (
                  <SelectItem key={variant.id} value={variant.id}>
                    {variant.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {productId && isLoadingVariants && (
              <p role="status" className="text-sm text-muted-foreground">
                Cargando variantes…
              </p>
            )}
            {productId && hasVariantLoadError && (
              <p role="alert" className="text-sm text-destructive">
                No se pudieron cargar las variantes.{" "}
                <button
                  type="button"
                  className="underline underline-offset-4"
                  onClick={() => void refetchVariants()}
                >
                  Reintentar
                </button>
              </p>
            )}
            {productId &&
              !isLoadingVariants &&
              !hasVariantLoadError &&
              variants?.length === 0 && (
                <p role="status" className="text-sm text-muted-foreground">
                  Este producto no tiene variantes activas. El sistema requiere
                  una variante para registrar movimientos.
                </p>
              )}

            <FieldError errors={field.state.meta.errors} />
          </Field>
        )}
      </form.Field>

      <form.Field name={`items[${index}].quantity`}>
        {(field) => (
          <Field>
            <FieldLabel>Cantidad</FieldLabel>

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

            <FieldError errors={field.state.meta.errors} />
          </Field>
        )}
      </form.Field>

      {type === MovementType.ENTRY && (
        <form.Field name={`items[${index}].unitCostCents`}>
          {(field) => (
            <Field data-invalid={!field.state.meta.isValid}>
              <FieldLabel htmlFor={field.name}>Costo unitario (S/)</FieldLabel>

              <Input
                id={field.name}
                type="number"
                step="0.01"
                aria-invalid={!field.state.meta.isValid}
                aria-describedby={field.state.meta.isValid ? undefined : `${field.name}-error`}
                value={field.state.value ?? ""}
                onChange={(e) =>
                  field.handleChange(
                    e.target.value === "" ? 0 : Number(e.target.value)
                  )
                }
                onBlur={field.handleBlur}
              />

              <FieldError id={`${field.name}-error`} errors={field.state.meta.errors} />
            </Field>
          )}
        </form.Field>
      )}
    </div>
  );
}

export function MovementForm({ form, children }: Props) {
  const { data: products } = useProducts();
  const { data: warehouses } = useWarehouses();

  const type = useStore(form.store, (s) => s.values.type) as MovementType;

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
        <form.Field name="type">
          {(field) => {
            const hasError = field.state.meta.errors.length > 0;

            return (
              <Field data-invalid={hasError}>
                <FieldLabel>Tipo</FieldLabel>

                <Select
                  value={field.state.value}
                  onValueChange={(value) => {
                    const movementType = value as MovementType;

                    field.handleChange(movementType);

                    form.setFieldValue(
                      "reason",
                      MOVEMENT_TYPE_DEFAULT_REASON[movementType]
                    );
                  }}
                >
                  <SelectTrigger onBlur={field.handleBlur}>
                    <SelectValue placeholder="Seleccionar tipo" />
                  </SelectTrigger>

                  <SelectContent>
                    {Object.values(MovementType).map((value) => (
                      <SelectItem key={value} value={value}>
                        {MOVEMENT_TYPE_LABEL[value]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                {hasError && <FieldError errors={field.state.meta.errors} />}
              </Field>
            );
          }}
        </form.Field>

        <form.Field name="reason">
          {(field) => {
            const hasError = field.state.meta.errors.length > 0;

            return (
              <Field data-invalid={hasError}>
                <FieldLabel>Motivo</FieldLabel>

                <Select
                  value={field.state.value}
                  onValueChange={(value) =>
                    field.handleChange(value as MovementReason)
                  }
                >
                  <SelectTrigger onBlur={field.handleBlur}>
                    <SelectValue placeholder="Seleccionar motivo" />
                  </SelectTrigger>

                  <SelectContent>
                    {MOVEMENT_TYPE_REASONS[type]?.map((reason) => (
                      <SelectItem key={reason} value={reason}>
                        {MOVEMENT_REASON_LABEL[reason]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                {hasError && <FieldError errors={field.state.meta.errors} />}
              </Field>
            );
          }}
        </form.Field>

        {(type === MovementType.EXIT || type === MovementType.TRANSFER) && (
          <form.Field name="warehouseOriginId">
            {(field) => (
              <Field>
                <FieldLabel>Almacén origen</FieldLabel>

                <Select
                  value={field.state.value ?? ""}
                  onValueChange={(value) => field.handleChange(value || null)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Seleccionar almacén" />
                  </SelectTrigger>

                  <SelectContent>
                    {warehouses?.map((warehouse) => (
                      <SelectItem key={warehouse.id} value={warehouse.id}>
                        {warehouse.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <FieldError errors={field.state.meta.errors} />
              </Field>
            )}
          </form.Field>
        )}

        {(type === MovementType.ENTRY || type === MovementType.TRANSFER) && (
          <form.Field name="warehouseDestinationId">
            {(field) => (
              <Field>
                <FieldLabel>Almacén destino</FieldLabel>

                <Select
                  value={field.state.value ?? ""}
                  onValueChange={(value) => field.handleChange(value || null)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Seleccionar almacén" />
                  </SelectTrigger>

                  <SelectContent>
                    {warehouses?.map((warehouse) => (
                      <SelectItem key={warehouse.id} value={warehouse.id}>
                        {warehouse.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <FieldError errors={field.state.meta.errors} />
              </Field>
            )}
          </form.Field>
        )}

        <form.Field name="referenceNumber">
          {(field) => (
            <Field>
              <FieldLabel>Número de referencia</FieldLabel>

              <Input
                value={field.state.value ?? ""}
                onChange={(e) => field.handleChange(e.target.value || null)}
                onBlur={field.handleBlur}
              />

              <FieldError errors={field.state.meta.errors} />
            </Field>
          )}
        </form.Field>

        <form.Field name="notes">
          {(field) => (
            <Field>
              <FieldLabel>Notas</FieldLabel>

              <Input
                value={field.state.value ?? ""}
                onChange={(e) => field.handleChange(e.target.value || null)}
                onBlur={field.handleBlur}
              />

              <FieldError errors={field.state.meta.errors} />
            </Field>
          )}
        </form.Field>
      </FieldGroup>

      <Separator />

        <form.Field name="items" mode="array">
        {(itemsField) => (
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Ítems</span>

              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() =>
                  itemsField.pushValue({
                    productId: "",
                    variantId: "",
                    lotId: null,
                    quantity: 1,
                    unitCostCents: 0,
                  })
                }
              >
                <Plus className="size-4" />
                Agregar ítem
              </Button>
            </div>

            {(type === MovementType.EXIT || type === MovementType.TRANSFER) && (
              <p className="text-sm text-muted-foreground">
                Si no eliges un lote, el servidor asignará primero los lotes vigentes más próximos a vencer; los lotes sin vencimiento se usarán después por antigüedad. La cantidad puede dividirse entre varios lotes.
              </p>
            )}

            {itemsField.state.value.map((_, index) => (
              <MovementItem
                key={index}
                form={form}
                index={index}
                products={products ?? []}
                type={type}
                showRemove={itemsField.state.value.length > 1}
                onRemove={() => itemsField.removeValue(index)}
              />
            ))}
          </div>
        )}
      </form.Field>

      {children}
    </form>
  );
}
