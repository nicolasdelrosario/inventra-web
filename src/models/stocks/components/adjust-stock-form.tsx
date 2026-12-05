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
import type { AdjustStockForm } from "@/models/stocks/forms";
import { useStockBalance } from "@/models/stocks/queries";
import { adjustStockSchema } from "@/models/stocks/schemas";
import { WarehouseOptionsFeedback } from "@/models/warehouses/components/warehouse-options-feedback";
import { useWarehouses } from "@/models/warehouses/queries";

type Props = {
  form: AdjustStockForm;
  isPending: boolean;
  balanceConflict: boolean;
  onResetError: () => void;
  children: (canSubmit: boolean) => React.ReactNode;
};

export function AdjustStockForm({
  form,
  isPending,
  balanceConflict,
  onResetError,
  children,
}: Props) {
  const warehouseQuery = useWarehouses();
  const { data: warehouses } = warehouseQuery;

  const values = useStore(form.store, (s) => s.values);
  const { productId, variantId, warehouseId, quantity, reservedQuantity, expectedBalance } =
    values;
  const { data: selectedProduct } = useProductOptions({
    variables: { id: productId }, enabled: !!productId, staleTime: 0,
  });
  const fieldId = React.useId();
  const quantityInput = React.useRef<HTMLInputElement>(null);
  const balanceStatus = React.useRef<HTMLParagraphElement>(null);
  const focusQuantityAfterReview = React.useRef(false);
  const quantityErrorId = `${fieldId}-quantity-error`;
  const reservedErrorId = `${fieldId}-reserved-error`;
  const hasLocation = Boolean(productId && variantId && warehouseId);
  const {
    data: balance,
    isFetching,
    isError,
    refetch,
  } = useStockBalance({ productId, variantId, warehouseId });
  const balanceQueryFailed = isError && !isFetching;
  const changed = balanceConflict || Boolean(
    expectedBalance && balance && (
      expectedBalance.quantity !== balance.quantity ||
      expectedBalance.reservedQuantity !== balance.reservedQuantity
    )
  );
  const canEdit =
    hasLocation &&
    Boolean(expectedBalance && balance && !balance.hasLots) &&
    !changed &&
    !isError &&
    !isFetching;
  const hasChanges = Boolean(expectedBalance && (
    quantity !== expectedBalance.quantity ||
    reservedQuantity !== expectedBalance.reservedQuantity
  ));
  const validation = adjustStockSchema.safeParse(values);
  const issues = validation.success ? [] : validation.error.issues;
  const quantityError = issues.find((issue) => issue.path[0] === "quantity")?.message ?? (
    expectedBalance && quantity < expectedBalance.reservedQuantity
      ? "Libera primero las unidades reservadas para poder reducir la cantidad."
      : undefined
  );
  const reservedError = issues.find((issue) => issue.path[0] === "reservedQuantity")?.message;
  const canSubmit = canEdit && hasChanges && validation.success && !quantityError;
  const unreservedQuantity = quantity - reservedQuantity;

  const loadBalance = React.useCallback((edits?: { quantity?: number; reservedQuantity?: number }) => {
    if (!balance || balance.hasLots) return;
    form.setFieldValue("quantity", edits?.quantity ?? balance.quantity);
    form.setFieldValue("reservedQuantity", edits?.reservedQuantity ?? balance.reservedQuantity);
    form.setFieldValue("expectedBalance", {
      quantity: balance.quantity,
      reservedQuantity: balance.reservedQuantity,
    });
  }, [balance, form]);

  React.useEffect(() => {
    if (hasLocation && !expectedBalance && !isFetching && !isError)
      loadBalance();
  }, [expectedBalance, hasLocation, isError, isFetching, loadBalance]);

  React.useLayoutEffect(() => {
    if (!canEdit || !focusQuantityAfterReview.current) return;
    focusQuantityAfterReview.current = false;
    quantityInput.current?.focus();
  }, [canEdit]);

  function changeLocation() {
    focusQuantityAfterReview.current = false;
    form.setFieldValue("expectedBalance", undefined);
    onResetError();
  }

  function reviewCurrentBalance(keepChanges: boolean) {
    const edits = keepChanges && expectedBalance
      ? {
          quantity: quantity !== expectedBalance.quantity ? quantity : undefined,
          reservedQuantity: reservedQuantity !== expectedBalance.reservedQuantity
            ? reservedQuantity
            : undefined,
        }
      : undefined;
    focusQuantityAfterReview.current = true;
    loadBalance(edits);
    onResetError();
  }

  const variantQuery = useProductVariantsOptions({
    variables: { id: productId, includeInactive: "true" },
    enabled: !!productId,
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
                  includeInactive="true"
                  disabled={isPending}
                  errorId={hasError ? `${fieldId}-product-error` : undefined}
                  onSelect={(value) => {
                    field.handleChange(value);
                    form.setFieldValue("variantId", "");
                    changeLocation();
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
                  variants={variantQuery.data ?? undefined}
                  variantQuery={variantQuery}
                  disabled={isPending || !productId}
                  errorId={hasError ? `${fieldId}-variant-error` : undefined}
                  onSelect={(value) => {
                    field.handleChange(value);
                    changeLocation();
                  }}
                />
                <FieldError id={`${fieldId}-variant-error`} errors={field.state.meta.errors} />
              </Field>
            );
          }}
        </form.Field>

        <form.Field name="warehouseId">
          {(field) => {
            const hasError = field.state.meta.errors.length > 0;
            return (
              <Field data-invalid={hasError}>
                <FieldLabel htmlFor={`${fieldId}-warehouse`}>
                  Almacén
                </FieldLabel>
                <Select
                  disabled={!warehouses?.length}
                  value={field.state.value}
                  onValueChange={(value) => {
                    field.handleChange(value);
                    changeLocation();
                  }}
                >
                  <SelectTrigger
                    id={`${fieldId}-warehouse`}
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
                {hasError && <FieldError errors={field.state.meta.errors} />}
              </Field>
            );
          }}
        </form.Field>

        {hasLocation && (
          <div className="grid gap-2 border-t pt-3">
            {changed && !balance?.hasLots && (
              <p role="alert" className="text-sm font-medium">
                El saldo cambió mientras preparabas el ajuste.
              </p>
            )}
            <FieldDescription ref={balanceStatus} role="status" tabIndex={-1}>
              {balanceQueryFailed
                ? "No se pudo consultar el saldo."
                : !balance || isFetching
                  ? "Consultando el saldo actual…"
                  : balance.hasLots
                    ? "Ajusta este producto desde Movimientos para indicar el lote."
                    : `Saldo actual ${balance.quantity} unidades. Reservadas ${balance.reservedQuantity}.`}
            </FieldDescription>
            {balanceQueryFailed ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-fit"
                onClick={() => {
                  balanceStatus.current?.focus();
                  void refetch();
                }}
              >
                Reintentar consulta
              </Button>
            ) : (
              !isError && changed && balance && !balance.hasLots && (
                <>
                  {hasChanges && (
                    <FieldDescription>
                      Puedes mantener los valores que editaste y usar el saldo actual para los demás.
                    </FieldDescription>
                  )}
                  <div className="flex flex-wrap gap-2">
                    {hasChanges && (
                      <Button
                        type="button"
                        size="sm"
                        className="min-h-9"
                        disabled={isFetching}
                        onClick={() => reviewCurrentBalance(true)}
                      >
                        Conservar mis cambios
                      </Button>
                    )}
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="min-h-9"
                      disabled={isFetching}
                      onClick={() => reviewCurrentBalance(false)}
                    >
                      Cargar saldo actual
                    </Button>
                  </div>
                </>
              )
            )}
          </div>
        )}

        <form.Field name="quantity">
          {(field) => {
            const hasError = canEdit && Boolean(quantityError);
            return (
              <Field data-invalid={hasError}>
                <FieldLabel htmlFor={`${fieldId}-quantity`}>
                  Cantidad final
                </FieldLabel>
                <Input
                  id={`${fieldId}-quantity`}
                  ref={quantityInput}
                  aria-invalid={hasError}
                  aria-describedby={hasError ? quantityErrorId : undefined}
                  type="number"
                  min={expectedBalance?.reservedQuantity ?? 0}
                  disabled={!canEdit}
                  value={expectedBalance && Number.isFinite(field.state.value) ? field.state.value : ""}
                  onChange={(e) => field.handleChange(e.currentTarget.valueAsNumber)}
                  onBlur={field.handleBlur}
                />
                {hasError && <FieldError id={quantityErrorId}>{quantityError}</FieldError>}
              </Field>
            );
          }}
        </form.Field>

        <form.Field name="reservedQuantity">
          {(field) => {
            const hasError = canEdit && Boolean(reservedError);
            return (
              <Field data-invalid={hasError}>
                <FieldLabel htmlFor={`${fieldId}-reserved`}>
                  Cantidad reservada final
                </FieldLabel>
                <Input
                  id={`${fieldId}-reserved`}
                  aria-invalid={hasError}
                  aria-describedby={hasError ? reservedErrorId : undefined}
                  type="number"
                  min={0}
                  max={Number.isFinite(quantity) ? quantity : undefined}
                  disabled={!canEdit}
                  value={expectedBalance && Number.isFinite(field.state.value) ? field.state.value : ""}
                  onChange={(e) => field.handleChange(e.currentTarget.valueAsNumber)}
                  onBlur={field.handleBlur}
                />
                {hasError && <FieldError id={reservedErrorId}>{reservedError}</FieldError>}
              </Field>
            );
          }}
        </form.Field>
        {canEdit && (!hasChanges || canSubmit) && (
          <FieldDescription role="status">
            {hasChanges
              ? `Saldo final sin reservar ${unreservedQuantity} ${unreservedQuantity === 1 ? "unidad" : "unidades"}.`
              : "Modifica la cantidad o las reservas para registrar un ajuste."}
          </FieldDescription>
        )}
      </FieldSet>

      {children(canSave)}
    </form>
  );
}
