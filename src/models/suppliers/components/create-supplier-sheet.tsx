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
import { SupplierForm } from "@/models/suppliers/components/supplier-form";
import { useCreateSupplierForm } from "@/models/suppliers/forms";
import { useCreateSupplier } from "@/models/suppliers/queries";

export function CreateSupplierSheet() {
  const [open, setOpen] = React.useState(false);

  const { mutateAsync, isPending } = useCreateSupplier();

  const router = useRouter();

  const form = useCreateSupplierForm({
    defaultValues: {
      name: "",
      contact: null,
      ruc: null,
      phone: null,
      email: null,
      address: null,
      notes: null,
      isActive: true,
    },

    onSubmit: async (values) => {
      await mutateAsync(values, {
        onSuccess: () => {
          form.reset();
          setOpen(false);
          router.refresh();
          toast.success("Proveedor creado");
        },

        onError: (err) => toast.error(err.message),
      }).catch(() => undefined);
    },
  });

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button size="sm" variant="outline">
          <Plus />
          Nuevo proveedor
        </Button>
      </SheetTrigger>

      <SheetContent className="gap-2 data-[side=right]:w-full data-[side=right]:sm:max-w-md">
        <SheetHeader>
          <SheetTitle>Crear proveedor</SheetTitle>
          <SheetDescription>
            Completa los datos para crear un proveedor
          </SheetDescription>
        </SheetHeader>

        <SupplierForm form={form}>
          <SheetFooter className="shrink-0 flex-row justify-end border-t">
            <SheetClose asChild>
              <Button type="button" variant="outline">Cancelar</Button>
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
        </SupplierForm>
      </SheetContent>
    </Sheet>
  );
}
