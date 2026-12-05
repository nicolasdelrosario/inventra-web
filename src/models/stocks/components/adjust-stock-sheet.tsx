"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import * as React from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Spinner } from "@/components/ui/spinner";
import { useProductVariantsOptions } from "@/models/product-variants/queries";
import { useProductOptions } from "@/models/products/queries";
import { StockBalanceConflictError } from "@/models/stocks/balance-conflict";
import { AdjustStockForm } from "@/models/stocks/components/adjust-stock-form";
import { usePendingStockRequest } from "@/models/stocks/components/use-pending-stock-request";
import { useAdjustStockForm } from "@/models/stocks/forms";
import type { StocksService } from "@/models/stocks/mvc/service";
import { StockAdjustmentUnconfirmedError, useAdjustStock } from "@/models/stocks/queries";
import {
  adjustStockSchema,
  type RetryableAdjustStock,
  retryableAdjustStockSchema,
} from "@/models/stocks/schemas";
import { useWarehouses } from "@/models/warehouses/queries";

type Stocks = Awaited<ReturnType<typeof StocksService.getAll>>;
type Stock = Stocks["data"][number];

type Props = React.ComponentPropsWithRef<typeof Sheet> & {
  stock: Stock | null;
  storageKey: string;
  triggerId: string;
};

export function AdjustStockSheet({ stock, storageKey, triggerId, ...props }: Props) {
  const { mutateAsync, isPending, error, reset } = useAdjustStock();
  const [pending, storePending] = usePendingStockRequest(storageKey, retryableAdjustStockSchema);
  const submitting = useRef(false);
  const title = useRef<HTMLHeadingElement>(null);
  const router = useRouter();
  const balanceConflict = error instanceof StockBalanceConflictError;
  const showPosition = Boolean(props.open && pending);
  const { data: products } = useProductOptions({
    variables: { id: pending?.productId ?? "" }, enabled: showPosition,
  });
  const { data: variants } = useProductVariantsOptions({
    variables: { id: pending?.productId ?? "", selectedId: pending?.variantId, includeInactive: "true" },
    enabled: showPosition,
  });
  const { data: warehouses } = useWarehouses({ enabled: showPosition });
  const variant = variants?.find(({ id }) => id === pending?.variantId);
  const warehouse = warehouses?.find(({ id }) => id === pending?.warehouseId);
  const position = [products?.[0]?.name, variant?.name, variant?.sku, warehouse?.name].filter(Boolean).join(" · ");

  useEffect(() => {
    if (props.open && pending) title.current?.focus();
  }, [props.open, pending]);

  async function submitAdjustment(values: RetryableAdjustStock) {
    if (submitting.current) return;
    submitting.current = true;
    storePending(values);
    try {
      await mutateAsync(values);
      storePending(null);
      form.reset();
      props.onOpenChange?.(false);
      router.refresh();
      toast.success("Stock ajustado");
    } catch (error) {
      if (!(error instanceof StockAdjustmentUnconfirmedError)) {
        form.reset(adjustStockSchema.parse(values), { keepDefaultValues: true });
        storePending(null);
      }
    } finally {
      submitting.current = false;
    }
  }

  const form = useAdjustStockForm({
    defaultValues: {
      productId: stock?.productId ?? "",
      variantId: stock?.variantId ?? "",
      warehouseId: stock?.warehouseId ?? "",
      quantity: stock?.quantity ?? 0,
      reservedQuantity: stock?.reservedQuantity ?? 0,
    },
    onSubmit: async (values) => {
      if (values.expectedBalance) {
        await submitAdjustment({
          ...values,
          expectedBalance: values.expectedBalance,
          idempotencyKey: crypto.randomUUID(),
        });
      }
    },
  });

  return (
    <Sheet
      {...props}
      onOpenChange={(open) => {
        if (!open) {
          if (submitting.current) return;
          form.reset();
          reset();
        }
        props.onOpenChange?.(open);
      }}
    >
      <SheetContent
        className="gap-6 data-[side=right]:w-full data-[side=right]:sm:max-w-md"
        showCloseButton={!pending}
        onCloseAutoFocus={(event) => {
          const trigger = document.getElementById(triggerId);
          if (!trigger) return;
          event.preventDefault();
          trigger.focus();
        }}
      >
        <SheetHeader className="text-left">
          <SheetTitle ref={title} tabIndex={-1}>
            {pending ? "Confirmar ajuste de stock" : "Ajustar stock"}
          </SheetTitle>
          <SheetDescription>
            {pending
              ? position || "Cantidades enviadas para la posición seleccionada."
              : "Registra la cantidad final de una variante y sus reservas en el almacén."}
          </SheetDescription>
        </SheetHeader>
        {pending ? (
          <div className="flex flex-col gap-4 overflow-y-auto px-4">
            <dl className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 border-y py-3 text-sm">
              <dt>Cantidad final solicitada</dt>
              <dd className="font-medium tabular-nums">{pending.quantity.toLocaleString("es-PE")}</dd>
              <dt>Cantidad reservada solicitada</dt>
              <dd className="font-medium tabular-nums">{pending.reservedQuantity.toLocaleString("es-PE")}</dd>
            </dl>
            {!isPending && (
              <FieldError id="adjustment-result-error">
                {error?.message ?? "No se pudo confirmar el ajuste."}
              </FieldError>
            )}
            <SheetFooter className="gap-2 p-0 sm:space-x-0">
              <SheetClose asChild>
                <Button type="button" variant="outline" disabled={isPending}>Cerrar</Button>
              </SheetClose>
              <Button
                type="button"
                aria-disabled={isPending || undefined}
                aria-describedby={isPending ? undefined : "adjustment-result-error"}
                className="aria-disabled:opacity-50"
                onClick={() => void submitAdjustment(pending)}
              >
                {isPending ? <><Spinner aria-hidden="true" /> Confirmando…</> : "Reintentar el mismo ajuste"}
              </Button>
            </SheetFooter>
          </div>
        ) : (
          <AdjustStockForm
            form={form}
            isPending={isPending}
            balanceConflict={balanceConflict}
            onResetError={reset}
          >
            {(canSubmit) => (
              <>
                <FieldError>{balanceConflict ? undefined : error?.message}</FieldError>
                <SheetFooter className="gap-2 pt-2 sm:space-x-0">
                  <SheetClose asChild>
                    <Button type="button" variant="outline" disabled={isPending}>Cancelar</Button>
                  </SheetClose>
                  <Button type="submit" disabled={isPending || !canSubmit}>
                    {isPending ? <><Spinner aria-hidden="true" /> Ajustando…</> : "Ajustar"}
                  </Button>
                </SheetFooter>
              </>
            )}
          </AdjustStockForm>
        )}
      </SheetContent>
    </Sheet>
  );
}
