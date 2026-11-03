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
import { solesToCents } from "@/lib/money";
import { ProductForm } from "@/models/products/components/product-form";
import { useCreateProductForm } from "@/models/products/forms";
import { useCreateProduct } from "@/models/products/queries";
import type { CreateProductSchema } from "@/models/products/schemas";

export function CreateProductSheet() {
  const [open, setOpen] = React.useState(false);
  const [formReset, setFormReset] = React.useState(0);
  const { mutateAsync, isPending } = useCreateProduct();
  const router = useRouter();

  const form = useCreateProductForm({
    defaultValues: {
      name: "",
      description: null,
      sku: "",
      barcode: null,
      categoryId: null,
      unitOfMeasureId: null,
      hasVariants: false,
      hasLots: false,
      minStock: 0,
      maxStock: 0,
      costPriceCents: 0,
      salePriceCents: 0,
      isActive: true,
      tagIds: [],
    },
    onSubmit: async (values: CreateProductSchema) => {
      const payload: CreateProductSchema = {
        ...values,
        costPriceCents: solesToCents(values.costPriceCents),
        salePriceCents: solesToCents(values.salePriceCents),
      };

      await mutateAsync(payload, {
        onSuccess: () => {
          form.reset();
          setOpen(false);
          router.refresh();
          toast.success("Producto creado");
        },
        onError: (err) => {
          toast.error(err.message);
        },
      });
    },
  });

  return (
    <Sheet open={open} onOpenChange={(next) => { if (next && !open) setFormReset((value) => value + 1); setOpen(next); }}>
      <SheetTrigger asChild>
        <Button variant="outline" size="sm">
          <Plus />
          Nuevo producto
        </Button>
      </SheetTrigger>
      <SheetContent className="flex flex-col gap-6 sm:max-w-md">
        <SheetHeader className="text-left">
          <SheetTitle>Crear producto</SheetTitle>
          <SheetDescription>
            Completa los datos para crear un nuevo producto
          </SheetDescription>
        </SheetHeader>
        <ProductForm form={form} resetKey={`create-${formReset}`}>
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
        </ProductForm>
      </SheetContent>
    </Sheet>
  );
}
