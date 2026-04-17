"use client";

import { useRouter } from "next/navigation";
import * as React from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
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

type Stocks = Awaited<ReturnType<typeof StocksService.getAll>>;
type Stock = Stocks["data"][number];

type Props = React.ComponentPropsWithRef<typeof Sheet> & {
  stock: Stock | null;
};

export function TransferStockSheet({ stock, ...props }: Props) {
  const { mutateAsync, isPending } = useTransferStock();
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
      await mutateAsync(values, {
        onSuccess: () => {
          form.reset();
          props.onOpenChange?.(false);
          router.refresh();
          toast.success("Stock transferido");
        },
        onError: (err) => {
          toast.error(err.message);
        },
      });
    },
  });

  return (
    <Sheet {...props}>
      <SheetContent className="flex flex-col gap-6 sm:max-w-md">
        <SheetHeader className="text-left">
          <SheetTitle>Transferir stock</SheetTitle>
          <SheetDescription>
            Mueve unidades de un almacén a otro
          </SheetDescription>
        </SheetHeader>
        <TransferStockForm form={form}>
          <SheetFooter className="gap-2 pt-2 sm:space-x-0">
            <SheetClose asChild>
              <Button type="button" variant="outline" disabled={isPending}>
                Cancelar
              </Button>
            </SheetClose>
            <Button type="submit" disabled={isPending}>
              {isPending ? (
                <span className="flex items-center gap-2">
                  <Spinner />
                  Transfiriendo...
                </span>
              ) : (
                <span>Transferir</span>
              )}
            </Button>
          </SheetFooter>
        </TransferStockForm>
      </SheetContent>
    </Sheet>
  );
}
