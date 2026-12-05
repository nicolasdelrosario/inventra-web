"use client";

import { useStore } from "@tanstack/react-form-nextjs";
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
import { lotCalendarDay } from "@/models/lots/calendar";
import { UpdateLotFormComponent } from "@/models/lots/components/lot-form";
import { useUpdateLotForm } from "@/models/lots/forms";
import type { LotsService } from "@/models/lots/mvc/service";
import { useUpdateLot } from "@/models/lots/queries";
import type { UpdateLotFormSchema, UpdateLotSchema } from "@/models/lots/schemas";

type Lots = Awaited<ReturnType<typeof LotsService.getAll>>;
type Lot = Lots["data"][number];

type Props = React.ComponentPropsWithRef<typeof Sheet> & {
  lot: Lot | null;
};

function calendarDay(date: Date | null) {
  return date ? lotCalendarDay(date) : null;
}

function lotChanges(previous: UpdateLotFormSchema, draft: UpdateLotFormSchema): UpdateLotSchema {
  return {
    lotNumber: draft.lotNumber !== previous.lotNumber ? draft.lotNumber : undefined,
    manufactureDate: calendarDay(draft.manufactureDate) !== calendarDay(previous.manufactureDate)
      ? draft.manufactureDate : undefined,
    expirationDate: calendarDay(draft.expirationDate) !== calendarDay(previous.expirationDate)
      ? draft.expirationDate : undefined,
  };
}

export function UpdateLotSheet({ lot, ...props }: Props) {
  const { mutateAsync, isPending, error, reset: resetMutation } = useUpdateLot();
  const router = useRouter();

  const defaultValues = {
    lotNumber: lot?.lotNumber ?? "",
    manufactureDate: lot?.manufactureDate ?? null,
    expirationDate: lot?.expirationDate ?? null,
  };
  const form = useUpdateLotForm({
    defaultValues,
    onSubmit: async (draft) => {
      if (!lot || isPending) return;
      const data = lotChanges(defaultValues, draft);
      if (Object.values(data).every((value) => value === undefined)) return;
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
  const hasChanges = useStore(form.store, (state) =>
    Object.values(lotChanges(defaultValues, state.values)).some((value) => value !== undefined)
  );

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
        <UpdateLotFormComponent form={form} readOnly={isPending}>
          <FieldError id="lot-save-error">{error?.message}</FieldError>
          <SheetFooter className="gap-2 pt-2 sm:space-x-0">
            <SheetClose asChild>
              <Button type="button" variant="outline" disabled={isPending}>
                Cancelar
              </Button>
            </SheetClose>
            <Button
              type="submit"
              aria-disabled={isPending || !hasChanges}
              aria-describedby={error ? "lot-save-error" : undefined}
              className="aria-disabled:opacity-50"
            >
              {isPending ? (
                <span className="flex items-center gap-2">
                  <Spinner aria-hidden="true" />
                  Guardando…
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
