"use client";

import { Loader, Plus } from "lucide-react";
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
import { solesToCents } from "@/lib/money";
import { ProductSupplierForm } from "@/models/product-suppliers/components/product-supplier-form";
import { useCreateProductSupplierForm } from "@/models/product-suppliers/forms";
import { useCreateProductSupplier } from "@/models/product-suppliers/queries";
import { CreateProductSupplierSchema } from "@/models/product-suppliers/schemas";

type Props = {
  productId: string;
};

export function CreateProductSupplierSheet({ productId }: Props) {
  const [open, setOpen] = React.useState(false);
  const { mutateAsync, isPending } = useCreateProductSupplier();

  const router = useRouter();

  const form = useCreateProductSupplierForm({
    defaultValues: {
      supplierId: "",
      supplierSku: null,
      leadTimeDays: null,
      lastPrice: null,
    },
    onSubmit: async (values) => {
      const payload: CreateProductSupplierSchema = {
        ...values,
        lastPrice:
          values.lastPrice != null ? solesToCents(values.lastPrice) : null,
      };

      await mutateAsync(
        {
          productId,
          data: payload,
        },
        {
          onSuccess: () => {
            form.reset();
            setOpen(false);
            router.refresh();
            toast.success("Proveedor agregado");
          },
          onError: (err) => toast.error(err.message),
        }
      );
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
      <SheetContent className="flex flex-col gap-6 sm:max-w-md">
        <SheetHeader className="text-left">
          <SheetTitle>Agregar proveedor</SheetTitle>
          <SheetDescription>
            Asocia un proveedor a este producto
          </SheetDescription>
        </SheetHeader>
        <ProductSupplierForm form={form} showSupplierSelect>
          <SheetFooter className="gap-2 pt-2 sm:space-x-0">
            <SheetClose asChild>
              <Button type="button" variant="outline">
                Cancelar
              </Button>
            </SheetClose>
            <Button type="submit" disabled={isPending}>
              {isPending && <Loader className="mr-2 size-4 animate-spin" />}
              Agregar
            </Button>
          </SheetFooter>
        </ProductSupplierForm>
      </SheetContent>
    </Sheet>
  );
}
