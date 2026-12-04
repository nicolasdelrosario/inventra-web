"use client";

import { useStore } from "@tanstack/react-form-nextjs";
import * as React from "react";

import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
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
import { useProductVariantsOptions } from "@/models/product-variants/queries";
import { useProducts } from "@/models/products/queries";
import type { TransferStockForm } from "@/models/stocks/forms";
import { useStockBalance } from "@/models/stocks/queries";
import { inactiveWarehouseDestinationMessage } from "@/models/warehouses/destination-conflict";
import { useWarehouses } from "@/models/warehouses/queries";

type Props = {
  form: TransferStockForm;
  isPending: boolean;
  rejectedWarehouseId?: string;
  onResetError: () => void;
  children: (canSubmit: boolean) => React.ReactNode;
};

export function TransferStockForm({ form, isPending, rejectedWarehouseId, onResetError, children }: Props) {
  const { data: products } = useProducts();
  const { data: warehouses } = useWarehouses();
  const { productId, variantId, fromWarehouseId, toWarehouseId, quantity } = useStore(
    form.store,
    (s) => s.values
  );
  const fieldId = React.useId();
  const destinationInput = React.useRef<HTMLButtonElement>(null);
  const hasOrigin = Boolean(productId && variantId && fromWarehouseId);
  const {
    data: balance,
    isError,
    refetch,
  } = useStockBalance({
    productId,
    variantId,
    warehouseId: fromWarehouseId,
  });
  const transferable = balance?.transferableQuantity ?? 0;
  const exceedsBalance = Boolean(balance && quantity > transferable);
  const inactiveDestination = warehouses?.some((warehouse) => warehouse.id === toWarehouseId && !warehouse.isActive);
  const destinationError = inactiveDestination || (rejectedWarehouseId && toWarehouseId === rejectedWarehouseId)
    ? inactiveWarehouseDestinationMessage
    : undefined;
  React.useEffect(() => {
    if (rejectedWarehouseId && toWarehouseId === rejectedWarehouseId) {
      destinationInput.current?.focus();
    }
  }, [rejectedWarehouseId, toWarehouseId]);
  const canSubmit =
    hasOrigin &&
    !isError &&
    Number.isInteger(quantity) &&
    quantity > 0 &&
    !exceedsBalance &&
    !inactiveDestination &&
    transferable > 0 &&
    Boolean(toWarehouseId && toWarehouseId !== fromWarehouseId);

  const { data: variants } = useProductVariantsOptions({
    variables: { id: productId },
    enabled: !!productId,
  });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        e.stopPropagation();
        if (canSubmit) void form.handleSubmit();
      }}
      className="flex flex-col gap-4 overflow-y-auto px-4"
    >
      <FieldSet disabled={isPending} className="min-w-0">
        <form.Field name="productId">
          {(field) => {
            const hasError = field.state.meta.errors.length > 0;

            return (
              <Field data-invalid={hasError}>
                <FieldLabel htmlFor={`${fieldId}-product`}>Producto</FieldLabel>
                <Select
                  value={field.state.value}
                  onValueChange={(value) => {
                    field.handleChange(value);
                    form.setFieldValue("variantId", "");
                    onResetError();
                  }}
                >
                  <SelectTrigger
                    id={`${fieldId}-product`}
                    onBlur={field.handleBlur}
                  >
                    <SelectValue placeholder="Seleccionar producto" />
                  </SelectTrigger>
                  <SelectContent>
                    {products?.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.name} — {p.sku}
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
                <FieldLabel htmlFor={`${fieldId}-variant`}>Variante</FieldLabel>
                <Select
                  value={field.state.value}
                  onValueChange={(value) => {
                    field.handleChange(value);
                    onResetError();
                  }}
                  disabled={!productId}
                >
                  <SelectTrigger
                    id={`${fieldId}-variant`}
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
                {hasError && <FieldError errors={field.state.meta.errors} />}
              </Field>
            );
          }}
        </form.Field>

        <form.Field name="fromWarehouseId">
          {(field) => {
            const hasError = field.state.meta.errors.length > 0;
            return (
              <Field data-invalid={hasError}>
                <FieldLabel htmlFor={`${fieldId}-origin`}>
                  Almacén origen
                </FieldLabel>
                <Select
                  value={field.state.value}
                  onValueChange={(value) => {
                    field.handleChange(value);
                    onResetError();
                  }}
                >
                  <SelectTrigger
                    id={`${fieldId}-origin`}
                    onBlur={field.handleBlur}
                  >
                    <SelectValue placeholder="Seleccionar almacén origen" />
                  </SelectTrigger>
                  <SelectContent>
                    {warehouses?.map((w) => (
                      <SelectItem
                        key={w.id}
                        value={w.id}
                        disabled={w.id === toWarehouseId}
                      >
                        {w.name}
                        {!w.isActive && " · Inactivo"}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {hasError && <FieldError errors={field.state.meta.errors} />}
              </Field>
            );
          }}
        </form.Field>

        <form.Field name="toWarehouseId">
          {(field) => {
            const hasError = field.state.meta.errors.length > 0;
            return (
              <Field data-invalid={hasError || Boolean(destinationError)}>
                <FieldLabel htmlFor={`${fieldId}-destination`}>
                  Almacén destino
                </FieldLabel>
                <Select
                  value={field.state.value}
                  onValueChange={(value) => {
                    field.handleChange(value);
                    onResetError();
                  }}
                >
                  <SelectTrigger
                    id={`${fieldId}-destination`}
                    ref={destinationInput}
                    aria-invalid={hasError || Boolean(destinationError)}
                    aria-describedby={hasError || destinationError ? `${fieldId}-destination-error` : undefined}
                    onBlur={field.handleBlur}
                  >
                    <SelectValue placeholder="Seleccionar almacén destino" />
                  </SelectTrigger>
                  <SelectContent>
                    {warehouses?.map((w) => (
                      <SelectItem
                        key={w.id}
                        value={w.id}
                        disabled={!w.isActive || w.id === fromWarehouseId}
                      >
                        {w.name}
                        {!w.isActive && " · Inactivo"}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FieldError id={`${fieldId}-destination-error`} errors={field.state.meta.errors}>
                  {destinationError}
                </FieldError>
                {warehouses?.every((warehouse) => !warehouse.isActive) && (
                  <FieldDescription>No hay almacenes activos para usar como destino.</FieldDescription>
                )}
              </Field>
            );
          }}
        </form.Field>

        <form.Field name="quantity">
          {(field) => {
            const hasError = field.state.meta.errors.length > 0;

            return (
              <Field data-invalid={hasError || exceedsBalance}>
                <FieldLabel htmlFor={`${fieldId}-quantity`}>
                  Cantidad a transferir
                </FieldLabel>
                <Input
                  id={`${fieldId}-quantity`}
                  aria-describedby={`${fieldId}-balance`}
                  aria-invalid={hasError || exceedsBalance}
                  type="number"
                  min={1}
                  max={balance?.transferableQuantity}
                  disabled={!hasOrigin || isError || transferable === 0}
                  value={field.state.value || ""}
                  onChange={(e) =>
                    field.handleChange(
                      e.target.value === "" ? 0 : Number(e.target.value)
                    )
                  }
                  onBlur={field.handleBlur}
                />
                <FieldDescription id={`${fieldId}-balance`} role="status">
                  {!hasOrigin
                    ? "Selecciona el producto, la variante y el almacén origen."
                    : isError
                      ? "No se pudo consultar el saldo del almacén origen."
                      : balance
                        ? `Disponibles para transferir ${transferable} de ${balance.quantity} unidades${balance.hasLots ? " según los lotes vigentes" : ""}. Reservadas ${balance.reservedQuantity}.`
                        : "Consultando el saldo del almacén origen…"}
                </FieldDescription>
                {isError && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="w-fit"
                    onClick={() => void refetch()}
                  >
                    Reintentar consulta
                  </Button>
                )}
                {hasError && <FieldError errors={field.state.meta.errors} />}
              </Field>
            );
          }}
        </form.Field>
      </FieldSet>

      {children(canSubmit)}
    </form>
  );
}
