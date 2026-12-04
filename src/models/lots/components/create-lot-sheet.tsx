"use client";

import { Plus } from "lucide-react";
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
  SheetTrigger,
} from "@/components/ui/sheet";
import { Spinner } from "@/components/ui/spinner";
import { CreateLotFormComponent } from "@/models/lots/components/lot-form";
import { useCreateLotForm } from "@/models/lots/forms";
import { useCreateLot } from "@/models/lots/queries";

export function CreateLotSheet() {
  const [open, setOpen] = React.useState(false);
  const { mutateAsync, isPending, error, reset: resetMutation } = useCreateLot();
  const router = useRouter();

  const form = useCreateLotForm({
    defaultValues: {
      productId: "",
      variantId: "",
      warehouseId: "",
      lotNumber: "",
      manufactureDate: null,
      expirationDate: null,
    },
    onSubmit: async (values) => {
      try {
        await mutateAsync(values);
      } catch {
        return;
      }
      form.reset();
      setOpen(false);
      router.refresh();
      toast.success("Lote creado");
    },
  });

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (isPending) return;
        if (!next) {
          form.reset();
          resetMutation();
        }
        setOpen(next);
      }}
    >
      <SheetTrigger asChild>
        <Button variant="outline" size="sm">
          <Plus />
          Nuevo lote
        </Button>
      </SheetTrigger>
      <SheetContent className="gap-6 data-[side=right]:w-full data-[side=right]:sm:max-w-md">
        <SheetHeader className="text-left">
          <SheetTitle>Crear lote</SheetTitle>
          <SheetDescription>
            Registra sus datos; el saldo se crea mediante un movimiento de entrada.
          </SheetDescription>
        </SheetHeader>
        <CreateLotFormComponent form={form}>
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
                  Creando...
                </span>
              ) : (
                <span>Crear</span>
              )}
            </Button>
          </SheetFooter>
        </CreateLotFormComponent>
      </SheetContent>
    </Sheet>
  );
}
