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
import { WarehouseForm } from "@/models/warehouses/components/warehouse-form";
import { useCreateWarehouseForm } from "@/models/warehouses/forms";
import { useCreateWarehouse } from "@/models/warehouses/queries";
import type { CreateWarehouseSchema } from "@/models/warehouses/schemas";

export function CreateWarehouseSheet() {
  const [open, setOpen] = React.useState(false);
  const { mutateAsync, isPending } = useCreateWarehouse();
  const router = useRouter();

  const form = useCreateWarehouseForm({
    defaultValues: {
      name: "",
      address: null,
      district: null,
      province: null,
      department: null,
      country: "PE",
      responsibleUserId: null,
      isActive: true,
    },
    onSubmit: async (values: CreateWarehouseSchema) => {
      await mutateAsync(values, {
        onSuccess: () => {
          form.reset();
          setOpen(false);
          router.refresh();
          toast.success("Almacén creado");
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
          Nuevo almacén
        </Button>
      </SheetTrigger>
      <SheetContent className="flex flex-col gap-6 sm:max-w-md">
        <SheetHeader className="text-left">
          <SheetTitle>Crear almacén</SheetTitle>
          <SheetDescription>
            Completa los datos para crear un nuevo almacén
          </SheetDescription>
        </SheetHeader>
        <WarehouseForm form={form}>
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
        </WarehouseForm>
      </SheetContent>
    </Sheet>
  );
}
