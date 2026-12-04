"use client";

import { useStore } from "@tanstack/react-form-nextjs";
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
import { MovementReason, MovementType } from "@/core/constants";
import { MovementForm } from "@/models/movements/components/movement-form";
import { useCreateMovementForm } from "@/models/movements/forms";
import { MovementCatalogConflictError, MovementReferenceConflictError, useCreateMovement } from "@/models/movements/queries";
import { CreateMovementSchema } from "@/models/movements/schemas";
import { InactiveWarehouseDestinationError } from "@/models/warehouses/destination-conflict";

export function CreateMovementSheet() {
  const [open, setOpen] = React.useState(false);
  const { mutateAsync, isPending, error, variables } = useCreateMovement();
  const referenceError = error instanceof MovementReferenceConflictError ? error : undefined;
  const rejectedWarehouseId = error instanceof InactiveWarehouseDestinationError
    ? variables?.warehouseDestinationId ?? undefined
    : undefined;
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
      try {
        await mutateAsync(values);
      } catch {
        return;
      }

      form.reset();
      setOpen(false);
      router.refresh();
      toast.success("Movimiento registrado");
    },
  });
  const previousCatalogChanged = useStore(form.store, ({ values }) => {
    if (!(error instanceof MovementCatalogConflictError) || !variables) return false;
    return values.type !== variables.type || values.reason !== variables.reason ||
      values.items.length !== variables.items.length || values.items.some((item, index) =>
        item.productId !== variables.items[index]?.productId || item.variantId !== variables.items[index]?.variantId
      );
  });

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="outline" size="sm">
          <Plus />
          Nuevo movimiento
        </Button>
      </SheetTrigger>
      <SheetContent className="gap-4 data-[side=right]:w-full data-[side=right]:sm:max-w-lg">
        <SheetHeader className="text-left">
          <SheetTitle>Registrar movimiento</SheetTitle>
          <SheetDescription>
            Registra una entrada, salida o transferencia de inventario
          </SheetDescription>
        </SheetHeader>
        <MovementForm form={form} referenceError={referenceError} rejectedWarehouseId={rejectedWarehouseId}>
          <FieldError className="wrap-anywhere">{referenceError || rejectedWarehouseId || previousCatalogChanged ? undefined : error?.message}</FieldError>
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
        </MovementForm>
      </SheetContent>
    </Sheet>
  );
}
