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
import { CatalogPicker } from "@/models/products/components/catalog-picker";
import { useProductOptions } from "@/models/products/queries";
import type { TransferStockForm } from "@/models/stocks/forms";
import { useStockBalance } from "@/models/stocks/queries";
import { WarehouseOptionsFeedback } from "@/models/warehouses/components/warehouse-options-feedback";
import { getWarehouseSelectionIssue, type WarehouseSelectionRejection } from "@/models/warehouses/movement-conflict";
import { useWarehouses } from "@/models/warehouses/queries";

type Props = {
  form: TransferStockForm;
  isPending: boolean;
  warehouseRejection?: WarehouseSelectionRejection;
  onResetError: () => void;
  children: (canSubmit: boolean) => React.ReactNode;
};

export function TransferStockForm({ form, isPending, warehouseRejection, onResetError, children }: Props) {
  const warehouseQuery = useWarehouses();
  const { data: warehouses } = warehouseQuery;
  const { productId, variantId, fromWarehouseId, toWarehouseId, quantity } = useStore(
    form.store,
    (s) => s.values
  );
  const { data: selectedProduct } = useProductOptions({
    variables: { id: productId }, enabled: !!productId, staleTime: 0,
  });
  const fieldId = React.useId();
  const originInput = React.useRef<HTMLButtonElement>(null);
  const destinationInput = React.useRef<HTMLButtonElement>(null);
  const balanceStatus = React.useRef<HTMLParagraphElement>(null);
  const originIssue = getWarehouseSelectionIssue("origin", fromWarehouseId, warehouses, warehouseRejection);
  const destinationIssue = getWarehouseSelectionIssue("destination", toWarehouseId, warehouses, warehouseRejection);
  const rejectedSelection = warehouseRejection?.role === "origin" ? fromWarehouseId : toWarehouseId;
  const retiredId = warehouseRejection?.kind === "unavailable" ? warehouseRejection.warehouseId : undefined;
  const usableOriginId = originIssue ? "" : fromWarehouseId;
  const hasOrigin = Boolean(productId && variantId && usableOriginId);
  const {
    data: balance,
    isError,
    isFetching,
    refetch,
  } = useStockBalance({
    productId,
    variantId,
    warehouseId: usableOriginId,
  });
  const currentBalance = isFetching || isError ? undefined : balance;
  const balanceQueryFailed = isError && !isFetching;
  const transferable = currentBalance?.transferableQuantity ?? 0;
  const quantityError = currentBalance && quantity > transferable
    ? transferable === 0
      ? "El almacén origen ya no tiene unidades disponibles para transferir."
      : `Reduce la cantidad a ${transferable} ${transferable === 1 ? "unidad" : "unidades"} como máximo.`
    : undefined;
  React.useEffect(() => {
    if (!warehouseRejection || rejectedSelection !== warehouseRejection.warehouseId) return;
    const input = warehouseRejection.role === "origin" ? originInput.current : destinationInput.current;
    input?.focus({ preventScroll: true });
    input?.scrollIntoView({ block: "center" });
  }, [rejectedSelection, warehouseRejection]);
  const canSubmit =
    hasOrigin &&
    !isError &&
    Number.isInteger(quantity) &&
    quantity > 0 &&
    !quantityError &&
    !destinationIssue &&
    transferable > 0 &&
    Boolean(toWarehouseId && toWarehouseId !== fromWarehouseId);

  const variantQuery = useProductVariantsOptions({
    variables: { id: productId, warehouseId: usableOriginId || undefined, selectedId: variantId || undefined },
    enabled: !!productId,
    ...(usableOriginId ? { staleTime: 0 } : {}),
  });
  const selectedVariant = variantQuery.data?.find(({ id }) => id === variantId);
  const canSave = canSubmit && Boolean(selectedProduct?.[0] && selectedVariant);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        e.stopPropagation();
        if (canSave && !isPending) void form.handleSubmit();
      }}
      className="flex flex-col gap-4 overflow-y-auto px-4"
    >
      <FieldSet disabled={isPending} className="min-w-0">
        <form.Field name="fromWarehouseId">
          {(field) => {
            const hasError = field.state.meta.errors.length > 0;
            return (
              <Field data-invalid={hasError || Boolean(originIssue)}>
                <FieldLabel htmlFor={`${fieldId}-origin`}>
                  Almacén origen
                </FieldLabel>
                <Select
                  disabled={!warehouses?.length}
                  value={field.state.value}
                  onValueChange={(value) => {
                    field.handleChange(value);
                    onResetError();
                  }}
                >
                  <SelectTrigger
                    id={`${fieldId}-origin`}
                    ref={originInput}
                    aria-invalid={hasError || Boolean(originIssue)}
                    aria-describedby={hasError || originIssue ? `${fieldId}-origin-error` : undefined}
                    onBlur={field.handleBlur}
                  >
                    <SelectValue placeholder="Seleccionar almacén origen">
                      {originIssue?.kind === "unavailable" ? "Almacén no disponible" : undefined}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {warehouses?.map((w) => (
                      <SelectItem
                        key={w.id}
                        value={w.id}
                        disabled={w.id === toWarehouseId || w.id === retiredId}
                      >
                        {w.name}
                        {!w.isActive && " · Inactivo"}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <WarehouseOptionsFeedback query={warehouseQuery} />
                <FieldError id={`${fieldId}-origin-error`} errors={field.state.meta.errors}>
                  {originIssue?.message}
                </FieldError>
              </Field>
            );
          }}
        </form.Field>

        <form.Field name="productId">
          {(field) => {
            const hasError = field.state.meta.errors.length > 0;

            return (
              <Field data-invalid={hasError}>
                <FieldLabel htmlFor={`${fieldId}-product`}>Producto</FieldLabel>
                <CatalogPicker
                  id={`${fieldId}-product`}
                  label="Producto"
                  selected={selectedProduct?.[0]}
                  warehouseId={usableOriginId || undefined}
                  disabled={isPending}
                  errorId={hasError ? `${fieldId}-product-error` : undefined}
                  onSelect={(value) => {
                    field.handleChange(value);
                    form.setFieldValue("variantId", "");
                    onResetError();
                  }}
                />
                <FieldError id={`${fieldId}-product-error`} errors={field.state.meta.errors} />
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
                <CatalogPicker
                  id={`${fieldId}-variant`}
                  label="Variante"
                  selected={selectedVariant}
                  variants={variantQuery.data?.filter(({ selectable }) => selectable)}
                  variantQuery={variantQuery}
                  disabled={isPending || !productId}
                  errorId={hasError ? `${fieldId}-variant-error` : undefined}
                  onSelect={(value) => {
                    field.handleChange(value);
                    onResetError();
                  }}
                />
                <FieldError id={`${fieldId}-variant-error`} errors={field.state.meta.errors} />
              </Field>
            );
          }}
        </form.Field>

        <form.Field name="toWarehouseId">
          {(field) => {
            const hasError = field.state.meta.errors.length > 0;
            return (
              <Field data-invalid={hasError || Boolean(destinationIssue)}>
                <FieldLabel htmlFor={`${fieldId}-destination`}>
                  Almacén destino
                </FieldLabel>
                <Select
                  disabled={!warehouses?.length}
                  value={field.state.value}
                  onValueChange={(value) => {
                    field.handleChange(value);
                    onResetError();
                  }}
                >
                  <SelectTrigger
                    id={`${fieldId}-destination`}
                    ref={destinationInput}
                    aria-invalid={hasError || Boolean(destinationIssue)}
                    aria-describedby={hasError || destinationIssue ? `${fieldId}-destination-error` : undefined}
                    onBlur={field.handleBlur}
                  >
                    <SelectValue placeholder="Seleccionar almacén destino">
                      {destinationIssue?.kind === "unavailable" ? "Almacén no disponible" : undefined}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {warehouses?.map((w) => (
                      <SelectItem
                        key={w.id}
                        value={w.id}
                        disabled={!w.isActive || w.id === fromWarehouseId || w.id === retiredId}
                      >
                        {w.name}
                        {!w.isActive && " · Inactivo"}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FieldError id={`${fieldId}-destination-error`} errors={field.state.meta.errors}>
                  {destinationIssue?.message}
                </FieldError>
                {warehouses && warehouses.length > 0 && warehouses.every((warehouse) => !warehouse.isActive) && (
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
              <Field data-invalid={hasError || Boolean(quantityError)}>
                <FieldLabel htmlFor={`${fieldId}-quantity`}>
                  Cantidad a transferir
                </FieldLabel>
                <Input
                  id={`${fieldId}-quantity`}
                  aria-describedby={hasError || quantityError
                    ? `${fieldId}-balance ${fieldId}-quantity-error`
                    : `${fieldId}-balance`}
                  aria-invalid={hasError || Boolean(quantityError)}
                  type="number"
                  min={1}
                  max={currentBalance?.transferableQuantity}
                  disabled={!hasOrigin || isError || (!quantity && transferable === 0)}
                  value={field.state.value || ""}
                  onChange={(e) =>
                    field.handleChange(
                      e.target.value === "" ? 0 : Number(e.target.value)
                    )
                  }
                  onBlur={field.handleBlur}
                />
                <FieldDescription ref={balanceStatus} id={`${fieldId}-balance`} role="status" tabIndex={-1}>
                  {!hasOrigin
                    ? "Selecciona el producto, la variante y el almacén origen."
                    : balanceQueryFailed
                      ? "No se pudo consultar el saldo del almacén origen."
                      : currentBalance
                        ? `Disponibles para transferir ${transferable} de ${currentBalance.quantity} unidades${currentBalance.hasLots ? " según los lotes vigentes" : ""}. Reservadas ${currentBalance.reservedQuantity}.`
                        : "Consultando el saldo del almacén origen…"}
                </FieldDescription>
                {balanceQueryFailed && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="w-fit"
                    onClick={() => {
                      balanceStatus.current?.focus();
                      void refetch();
                    }}
                  >
                    Reintentar consulta
                  </Button>
                )}
                <FieldError id={`${fieldId}-quantity-error`} errors={field.state.meta.errors}>
                  {quantityError}
                </FieldError>
              </Field>
            );
          }}
        </form.Field>
      </FieldSet>

      {children(canSave)}
    </form>
  );
}
