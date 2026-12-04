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
import { UpdateLotFormComponent } from "@/models/lots/components/lot-form";
import { useUpdateLotForm } from "@/models/lots/forms";
import type { LotsService } from "@/models/lots/mvc/service";
import { useUpdateLot } from "@/models/lots/queries";

type Lots = Awaited<ReturnType<typeof LotsService.getAll>>;
type Lot = Lots["data"][number];

type Props = React.ComponentPropsWithRef<typeof Sheet> & {
  lot: Lot | null;
};

export function UpdateLotSheet({ lot, ...props }: Props) {
  const { mutateAsync, isPending, error, reset: resetMutation } = useUpdateLot();
  const router = useRouter();

  const form = useUpdateLotForm({
    defaultValues: {
      lotNumber: lot?.lotNumber ?? "",
      manufactureDate: lot?.manufactureDate ?? null,
      expirationDate: lot?.expirationDate ?? null,
    },
    onSubmit: async (data) => {
      if (!lot) return;
      try {
        await mutateAsync({ id: lot.id, data });
      } catch {
        return;
      }
      form.reset();
      props.onOpenChange?.(false);
      router.refresh();
      toast.success("Lote actualizado");
    },
  });

  return (
    <Sheet
      {...props}
      onOpenChange={(next) => {
        if (isPending) return;
        if (!next) {
          form.reset();
          resetMutation();
        }
        props.onOpenChange?.(next);
      }}
    >
      <SheetContent className="gap-6 data-[side=right]:w-full data-[side=right]:sm:max-w-md">
        <SheetHeader className="text-left">
          <SheetTitle>Editar lote</SheetTitle>
          <SheetDescription className="wrap-anywhere">
            {lot && `${lot.productName} · ${lot.variantName} · ${lot.warehouseName}`}
          </SheetDescription>
        </SheetHeader>
        <UpdateLotFormComponent form={form}>
          <FieldError>{error?.message}</FieldError>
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
                  Guardando...
                </span>
              ) : (
                <span>Guardar</span>
              )}
            </Button>
          </SheetFooter>
        </UpdateLotFormComponent>
      </SheetContent>
    </Sheet>
  );
}
