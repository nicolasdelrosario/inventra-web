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

  const { productId, variantId, warehouseId, quantity, expectedBalance } =
    useStore(form.store, (s) => s.values);
  const fieldId = React.useId();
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
  const canSubmit =
    hasLocation &&
    Boolean(expectedBalance && balance && !balance.hasLots) &&
    !changed &&
    !isError &&
    !isFetching;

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
        form.handleSubmit();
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
            const hasError = field.state.meta.errors.length > 0;
            return (
              <Field data-invalid={hasError}>
                <FieldLabel htmlFor={`${fieldId}-quantity`}>
                  Cantidad final
                </FieldLabel>
                <Input
                  id={`${fieldId}-quantity`}
                  aria-invalid={hasError}
                  type="number"
                  min={expectedBalance?.reservedQuantity ?? 0}
                  disabled={!canSubmit}
                  value={expectedBalance ? field.state.value : ""}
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

        <form.Field name="reservedQuantity">
          {(field) => {
            const hasError = field.state.meta.errors.length > 0;
            return (
              <Field data-invalid={hasError}>
                <FieldLabel htmlFor={`${fieldId}-reserved`}>
                  Cantidad reservada final
                </FieldLabel>
                <Input
                  id={`${fieldId}-reserved`}
                  aria-invalid={hasError}
                  type="number"
                  min={0}
                  max={quantity}
                  disabled={!canSubmit}
                  value={expectedBalance ? field.state.value : ""}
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
      </FieldSet>

      {children(canSubmit)}
    </form>
  );
}
