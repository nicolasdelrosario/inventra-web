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
import type { AdjustStockForm } from "@/models/stocks/forms";
import { useStockBalance } from "@/models/stocks/queries";
import { adjustStockSchema } from "@/models/stocks/schemas";
import { useWarehouses } from "@/models/warehouses/queries";

type Props = {
  form: AdjustStockForm;
  isPending: boolean;
  onResetError: () => void;
  children: (canSubmit: boolean) => React.ReactNode;
};

export function AdjustStockForm({ form, isPending, onResetError, children }: Props) {
  const { data: products } = useProducts();
  const { data: warehouses } = useWarehouses();

  const values = useStore(form.store, (s) => s.values);
  const { productId, variantId, warehouseId, quantity, reservedQuantity, expectedBalance } =
    values;
  const fieldId = React.useId();
  const quantityErrorId = `${fieldId}-quantity-error`;
  const reservedErrorId = `${fieldId}-reserved-error`;
  const hasLocation = Boolean(productId && variantId && warehouseId);
  const {
    data: balance,
    isFetching,
    isError,
    refetch,
  } = useStockBalance({ productId, variantId, warehouseId });
  const changed = Boolean(
    expectedBalance &&
    balance &&
    (expectedBalance.quantity !== balance.quantity ||
      expectedBalance.reservedQuantity !== balance.reservedQuantity)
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

  const loadBalance = React.useCallback(() => {
    if (!balance || balance.hasLots) return;
    form.setFieldValue("quantity", balance.quantity);
    form.setFieldValue("reservedQuantity", balance.reservedQuantity);
    form.setFieldValue("expectedBalance", {
      quantity: balance.quantity,
      reservedQuantity: balance.reservedQuantity,
    });
  }, [balance, form]);

  React.useEffect(() => {
    if (hasLocation && !expectedBalance && !isFetching && !isError)
      loadBalance();
  }, [expectedBalance, hasLocation, isError, isFetching, loadBalance]);

  function changeLocation() {
    form.setFieldValue("expectedBalance", undefined);
    onResetError();
  }

  const { data: variants } = useProductVariantsOptions({
    variables: { id: productId },
    enabled: !!productId,
  });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        e.stopPropagation();
        if (canSubmit && !isPending) void form.handleSubmit();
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
                    changeLocation();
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
                    changeLocation();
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

        <form.Field name="warehouseId">
          {(field) => {
            const hasError = field.state.meta.errors.length > 0;
            return (
              <Field data-invalid={hasError}>
                <FieldLabel htmlFor={`${fieldId}-warehouse`}>
                  Almacén
                </FieldLabel>
                <Select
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
                {hasError && <FieldError errors={field.state.meta.errors} />}
              </Field>
            );
          }}
        </form.Field>

        {hasLocation && (
          <div className="grid gap-2 border-t pt-3">
            <FieldDescription role="status">
              {isError
                ? "No se pudo consultar el saldo."
                : !balance
                  ? "Consultando el saldo actual…"
                  : balance.hasLots
                    ? "Ajusta este producto desde Movimientos para indicar el lote."
                    : `Saldo actual ${balance.quantity} unidades. Reservadas ${balance.reservedQuantity}.`}
            </FieldDescription>
            {isError ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-fit"
                onClick={() => void refetch()}
              >
                Reintentar consulta
              </Button>
            ) : (
              changed && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="w-fit"
                  onClick={() => {
                    loadBalance();
                    onResetError();
                  }}
                >
                  Cargar saldo actual
                </Button>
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

      {children(canSubmit)}
    </form>
  );
}
