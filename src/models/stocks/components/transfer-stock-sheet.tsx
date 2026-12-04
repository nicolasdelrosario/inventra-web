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
import { TransferStockForm } from "@/models/stocks/components/transfer-stock-form";
import { useTransferStockForm } from "@/models/stocks/forms";
import type { StocksService } from "@/models/stocks/mvc/service";
import { useTransferStock } from "@/models/stocks/queries";
import type { TransferStockSchema } from "@/models/stocks/schemas";
import { InactiveWarehouseDestinationError } from "@/models/warehouses/destination-conflict";

type Stocks = Awaited<ReturnType<typeof StocksService.getAll>>;
type Stock = Stocks["data"][number];

type Props = React.ComponentPropsWithRef<typeof Sheet> & {
  stock: Stock | null;
};

export function TransferStockSheet({ stock, ...props }: Props) {
  const { mutateAsync, isPending, error, reset, variables } = useTransferStock();
  const rejectedWarehouseId = error instanceof InactiveWarehouseDestinationError
    ? variables?.toWarehouseId
    : undefined;
  const router = useRouter();

  const form = useTransferStockForm({
    defaultValues: {
      productId: stock?.productId ?? "",
      variantId: stock?.variantId ?? "",
      fromWarehouseId: stock?.warehouseId ?? "",
      toWarehouseId: "",
      quantity: 0,
    },
    onSubmit: async (values: TransferStockSchema) => {
      try {
        await mutateAsync(values);
      } catch {
        return;
      }
      form.reset();
      props.onOpenChange?.(false);
      router.refresh();
      toast.success("Stock transferido");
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
      <SheetContent className="gap-6 data-[side=right]:w-full data-[side=right]:sm:max-w-md">
        <SheetHeader className="text-left">
          <SheetTitle>Transferir stock</SheetTitle>
          <SheetDescription>
            Consulta el saldo de origen antes de mover unidades.
          </SheetDescription>
        </SheetHeader>
        <TransferStockForm form={form} isPending={isPending} onResetError={reset} rejectedWarehouseId={rejectedWarehouseId}>
          {(canSubmit) => (
            <>
              <FieldError className="wrap-anywhere">{rejectedWarehouseId ? undefined : error?.message}</FieldError>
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
                      Transfiriendo…
                    </span>
                  ) : (
                    <span>Transferir</span>
                  )}
                </Button>
              </SheetFooter>
            </>
          )}
        </TransferStockForm>
      </SheetContent>
    </Sheet>
  );
}
