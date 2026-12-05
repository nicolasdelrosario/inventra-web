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
import { ProductSupplierForm } from "@/models/product-suppliers/components/product-supplier-form";
import { useProductSupplierForm } from "@/models/product-suppliers/forms";
import { useCreateProductSupplier } from "@/models/product-suppliers/queries";

type Props = {
  productId: string;
};

export function CreateProductSupplierSheet({ productId }: Props) {
  const [open, setOpen] = React.useState(false);
  const { mutateAsync, isPending } = useCreateProductSupplier();

  const router = useRouter();

  const form = useProductSupplierForm({
    defaultValues: {
      supplierId: "",
      supplierSku: null,
      leadTimeDays: "",
      lastPrice: "",
    },
    onSubmit: async (data) => {
      await mutateAsync(
        { productId, data },
        {
          onSuccess: () => {
            form.reset();
            setOpen(false);
            router.refresh();
            toast.success("Proveedor agregado");
          },
          onError: (err) => toast.error(err.message),
        }
      ).catch(() => undefined);
    },
  });

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="outline" size="sm">
          <Plus />
          Agregar proveedor
        </Button>
      </SheetTrigger>
      <SheetContent className="gap-2 data-[side=right]:w-full data-[side=right]:sm:max-w-md">
        <SheetHeader className="text-left">
          <SheetTitle>Agregar proveedor</SheetTitle>
          <SheetDescription>
            El SKU, el plazo y el precio son opcionales.
          </SheetDescription>
        </SheetHeader>
        <ProductSupplierForm form={form} showSupplierSelect>
          <SheetFooter className="shrink-0 flex-row justify-end border-t">
            <SheetClose asChild>
              <Button type="button" variant="outline">
                Cancelar
              </Button>
            </SheetClose>
            <Button type="submit" disabled={isPending}>
              {isPending ? (
                <span className="flex items-center gap-2">
                  <Spinner />
                  Agregando…
                </span>
              ) : (
                <span>Agregar</span>
              )}
            </Button>
          </SheetFooter>
        </ProductSupplierForm>
      </SheetContent>
    </Sheet>
  );
}
