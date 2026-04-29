"use client";

import { Plus } from "lucide-react";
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
  SheetTrigger,
} from "@/components/ui/sheet";
import { Spinner } from "@/components/ui/spinner";
import { MovementReason, MovementType } from "@/core/constants";
import { MovementFormComponent } from "@/models/movements/components/movement-form";
import { useCreateMovementForm } from "@/models/movements/forms";
import { useCreateMovement } from "@/models/movements/queries";
import { CreateMovementSchema } from "@/models/movements/schemas";

export function CreateMovementSheet() {
  const [open, setOpen] = React.useState(false);
  const { mutateAsync, isPending } = useCreateMovement();
  const router = useRouter();

  const form = useCreateMovementForm({
    defaultValues: {
      type: MovementType.ENTRY,
      reason: MovementReason.PURCHASE,

      referenceNumber: null,
      notes: null,

      warehouseOriginId: null,
      warehouseDestinationId: null,

      responsibleUserId: null,

      items: [
        {
          productId: "",
          variantId: "",
          lotId: null,
          quantity: 1,
          unitCostCents: null,
        },
      ],
    },
    onSubmit: async (values: CreateMovementSchema) => {
      console.log(values);

      await mutateAsync(values, {
        onSuccess: () => {
          form.reset();
          setOpen(false);
          router.refresh();
          toast.success("Movimiento registrado");
        },
        onError: (err) => {
          toast.error(err.message);
        },
      });
    },
  });

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="outline" size="sm">
          <Plus />
          Nuevo movimiento
        </Button>
      </SheetTrigger>
      <SheetContent className="flex flex-col gap-6 sm:max-w-lg">
        <SheetHeader className="text-left">
          <SheetTitle>Registrar movimiento</SheetTitle>
          <SheetDescription>
            Registra una entrada, salida o transferencia de inventario
          </SheetDescription>
        </SheetHeader>
        <MovementFormComponent form={form}>
          <SheetFooter className="gap-2 pt-2 sm:space-x-0">
            <SheetClose asChild>
              <Button type="button" variant="outline">
                Cancelar
              </Button>
            </SheetClose>
            <Button type="submit" disabled={isPending}>
              {isPending ? (
                <span className="flex items-center gap-2">
                  <Spinner />
                  Registrando...
                </span>
              ) : (
                <span>Registrar</span>
              )}
            </Button>
          </SheetFooter>
        </MovementFormComponent>
      </SheetContent>
    </Sheet>
  );
}
