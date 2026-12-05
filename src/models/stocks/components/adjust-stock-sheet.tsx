"use client";

import { useRouter } from "next/navigation";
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
import { StockBalanceConflictError } from "@/models/stocks/balance-conflict";
import { AdjustStockForm } from "@/models/stocks/components/adjust-stock-form";
import { useAdjustStockForm } from "@/models/stocks/forms";
import type { StocksService } from "@/models/stocks/mvc/service";
import { useAdjustStock } from "@/models/stocks/queries";
import type { AdjustStockSchema } from "@/models/stocks/schemas";

type Stocks = Awaited<ReturnType<typeof StocksService.getAll>>;
type Stock = Stocks["data"][number];

type Props = React.ComponentPropsWithRef<typeof Sheet> & {
  stock: Stock | null;
  triggerId: string;
};

export function AdjustStockSheet({ stock, triggerId, ...props }: Props) {
  const { mutateAsync, isPending, error, reset } = useAdjustStock();
  const router = useRouter();
  const balanceConflict = error instanceof StockBalanceConflictError;

  const form = useAdjustStockForm({
    defaultValues: {
      productId: stock?.productId ?? "",
      variantId: stock?.variantId ?? "",
      warehouseId: stock?.warehouseId ?? "",
      quantity: stock?.quantity ?? 0,
      reservedQuantity: stock?.reservedQuantity ?? 0,
    },
    onSubmit: async (values: AdjustStockSchema) => {
      if (!values.expectedBalance) return;
      try {
        await mutateAsync(values);
      } catch {
        return;
      }
      form.reset();
      props.onOpenChange?.(false);
      router.refresh();
      toast.success("Stock ajustado");
    },
  });

  return (
    <Sheet
      {...props}
      onOpenChange={(open) => {
        if (!open) {
          if (isPending) return;
          form.reset();
          reset();
        }
        props.onOpenChange?.(open);
      }}
    >
      <SheetContent
        className="gap-6 data-[side=right]:w-full data-[side=right]:sm:max-w-md"
        onCloseAutoFocus={(event) => {
          const trigger = document.getElementById(triggerId);
          if (!trigger) return;
          event.preventDefault();
          trigger.focus();
        }}
      >
        <SheetHeader className="text-left">
          <SheetTitle>Ajustar stock</SheetTitle>
          <SheetDescription>
            Registra la cantidad final de una variante y sus reservas en el
            almacén.
          </SheetDescription>
        </SheetHeader>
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
                  <Button type="button" variant="outline" disabled={isPending}>
                    Cancelar
                  </Button>
                </SheetClose>
                <Button type="submit" disabled={isPending || !canSubmit}>
                  {isPending ? (
                    <span className="flex items-center gap-2">
                      <Spinner />
                      Ajustando…
                    </span>
                  ) : (
                    <span>Ajustar</span>
                  )}
                </Button>
              </SheetFooter>
            </>
          )}
        </AdjustStockForm>
      </SheetContent>
    </Sheet>
  );
}
