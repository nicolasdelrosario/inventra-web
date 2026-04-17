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
import { AdjustStockForm } from "@/models/stocks/components/adjust-stock-form";
import { useAdjustStockForm } from "@/models/stocks/forms";
import type { StocksService } from "@/models/stocks/mvc/service";
import { useAdjustStock } from "@/models/stocks/queries";
import type { AdjustStockSchema } from "@/models/stocks/schemas";

type Stocks = Awaited<ReturnType<typeof StocksService.getAll>>;
type Stock = Stocks["data"][number];

type Props = React.ComponentPropsWithRef<typeof Sheet> & {
  stock: Stock | null;
};

export function AdjustStockSheet({ stock, ...props }: Props) {
  const { mutateAsync, isPending } = useAdjustStock();
  const router = useRouter();

  const form = useAdjustStockForm({
    defaultValues: {
      productId: stock?.productId ?? "",
      variantId: stock?.variantId ?? "",
      warehouseId: stock?.warehouseId ?? "",
      quantity: stock?.quantity ?? 0,
      reservedQuantity: stock?.reservedQuantity ?? 0,
    },
    onSubmit: async (values: AdjustStockSchema) => {
      await mutateAsync(values, {
        onSuccess: () => {
          form.reset();
          props.onOpenChange?.(false);
          router.refresh();
          toast.success("Stock ajustado");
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
          <SheetTitle>Ajustar stock</SheetTitle>
          <SheetDescription>
            Corrige manualmente la cantidad de un producto en un almacén
          </SheetDescription>
        </SheetHeader>
        <AdjustStockForm form={form}>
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
                  Ajustando...
                </span>
              ) : (
                <span>Ajustar</span>
              )}
            </Button>
          </SheetFooter>
        </AdjustStockForm>
      </SheetContent>
    </Sheet>
  );
}
