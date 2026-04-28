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
import { CreateLotFormComponent } from "@/models/lots/components/lot-form";
import { useCreateLotForm } from "@/models/lots/forms";
import { useCreateLot } from "@/models/lots/queries";

export function CreateLotSheet() {
  const [open, setOpen] = React.useState(false);
  const { mutateAsync, isPending } = useCreateLot();
  const router = useRouter();

  const form = useCreateLotForm({
    defaultValues: {
      productId: "",
      variantId: "",
      warehouseId: "",
      lotNumber: "",
      manufactureDate: null,
      expirationDate: null,
      initialQuantity: 0,
      currentQuantity: 0,
    },
    onSubmit: async (values) => {
      await mutateAsync(values, {
        onSuccess: () => {
          form.reset();
          setOpen(false);
          router.refresh();
          toast.success("Lote creado");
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
          Nuevo lote
        </Button>
      </SheetTrigger>
      <SheetContent className="flex flex-col gap-6 sm:max-w-md">
        <SheetHeader className="text-left">
          <SheetTitle>Crear lote</SheetTitle>
          <SheetDescription>
            Completa los datos para registrar un nuevo lote
          </SheetDescription>
        </SheetHeader>
        <CreateLotFormComponent form={form}>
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
